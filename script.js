let originalData = [];
let selectedSleepCategory = null;

d3.csv("data/final_d3.csv").then(data => {
  data.forEach(d => {
    d.age = +d.age;
    d.gender = +d.gender;
    d.bmi = +d.bmi;
    d.daily_steps = +d.daily_steps;
    d.sleep_hours = +d.sleep_hours;
    d.smoker = +d.smoker;
    d.alcohol = +d.alcohol;
    d.resting_hr = +d.resting_hr;
    d.cholesterol = +d.cholesterol;
    d.family_history = +d.family_history;
    d.disease_risk = +d.disease_risk;
    d.risk_index = +d.risk_index;

    if (d.age < 30) d.age_group = "18-29";
    else if (d.age < 40) d.age_group = "30-39";
    else if (d.age < 50) d.age_group = "40-49";
    else if (d.age < 60) d.age_group = "50-59";
    else d.age_group = "60+";

    if (d.sleep_hours < 6) d.sleep_category = "Low Sleep";
    else if (d.sleep_hours <= 8) d.sleep_category = "Normal Sleep";
    else d.sleep_category = "High Sleep";
  });

  originalData = data;
  drawFilteredView();

  d3.select("#genderFilter").on("change", drawFilteredView);
  d3.select("#ageFilter").on("change", drawFilteredView);
});

function getFilteredData() {
  const genderValue = d3.select("#genderFilter").property("value");
  const ageValue = d3.select("#ageFilter").property("value");

  let filtered = originalData;

  if (genderValue !== "all") {
    filtered = filtered.filter(d => d.gender === +genderValue);
  }

  if (ageValue !== "all") {
    filtered = filtered.filter(d => d.age_group === ageValue);
  }

  return filtered;
}

function drawFilteredView() {
  const filtered = getFilteredData();
  drawAll(filtered);
}

function drawAll(data) {
  d3.select("#sleepChart").selectAll("*").remove();
  d3.select("#heatmapChart").selectAll("*").remove();
  d3.select("#barChart").selectAll("*").remove();
  d3.selectAll(".tooltip").remove();

  const scatterData = selectedSleepCategory
    ? data.filter(d => d.sleep_category === selectedSleepCategory)
    : data;

  drawSleepScatter("#sleepChart", scatterData, selectedSleepCategory);
  drawBMIHeatmap("#heatmapChart", data);
  drawSleepBar("#barChart", data);
}

function drawSleepScatter(container, data, activeCategory) {
  const width = 420;
  const height = 350;
  const margin = { top: 35, right: 20, bottom: 50, left: 55 };

  const svg = d3.select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip");

  const sample = data.slice(0, 5000);

  if (sample.length === 0) {
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", height / 2)
      .attr("text-anchor", "middle")
      .style("font-size", "14px")
      .style("fill", "#6b7280")
      .text("No data available for selected filters");
    return;
  }

  const x = d3.scaleLinear()
    .domain(d3.extent(sample, d => d.sleep_hours))
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear()
    .domain(d3.extent(sample, d => d.risk_index))
    .nice()
    .range([height - margin.bottom, margin.top]);

  const color = d3.scaleSequential()
    .domain(d3.extent(sample, d => d.risk_index))
    .interpolator(d3.interpolateBlues);

  svg.append("text")
    .attr("x", margin.left)
    .attr("y", 18)
    .style("font-size", "12px")
    .style("font-weight", "600")
    .style("fill", "#374151")
    .text(
      activeCategory
        ? `Showing: ${activeCategory}`
        : "Showing: All Sleep Categories"
    );

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  svg.selectAll("circle")
    .data(sample)
    .enter()
    .append("circle")
    .attr("cx", d => x(d.sleep_hours) + (Math.random() - 0.5) * 6)
    .attr("cy", d => y(d.risk_index))
    .attr("r", 2.4)
    .attr("fill", d => color(d.risk_index))
    .attr("opacity", 0.22)
    .on("mouseover", function(event, d) {
      tooltip
        .style("opacity", 1)
        .html(
          `Sleep Hours: ${d.sleep_hours}<br>` +
          `Risk Index: ${d.risk_index.toFixed(2)}<br>` +
          `Sleep Category: ${d.sleep_category}`
        );
    })
    .on("mousemove", function(event) {
      tooltip
        .style("left", `${event.pageX + 10}px`)
        .style("top", `${event.pageY - 20}px`);
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0);
    })
    .on("mousemove", function(event) {
      tooltip
        .style("left", `${event.pageX + 10}px`)
        .style("top", `${event.pageY - 20}px`);
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0);
    });

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .attr("text-anchor", "middle")
    .text("Sleep Hours");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 18)
    .attr("text-anchor", "middle")
    .text("Risk Index");

  svg.selectAll("text")
    .style("font-size", "12px")
    .style("fill", "#374151");

  svg.selectAll("path,line")
    .style("stroke", "#9ca3af");
}

function drawBMIHeatmap(container, data) {
  const width = 560;
  const height = 460;
  const margin = { top: 40, right: 20, bottom: 60, left: 80 };

  const svg = d3.select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip");

  const categorized = data.map(d => {
    let bmi_category = "";

    if (d.bmi < 18.5) bmi_category = "Underweight";
    else if (d.bmi < 25) bmi_category = "Normal";
    else if (d.bmi < 30) bmi_category = "Overweight";
    else bmi_category = "Obese";

    return { ...d, bmi_category };
  });

  const ageOrder = ["18-29", "30-39", "40-49", "50-59", "60+"];
  const bmiOrder = ["Underweight", "Normal", "Overweight", "Obese"];

  const grouped = d3.rollups(
    categorized,
    v => d3.mean(v, d => d.risk_index),
    d => d.age_group,
    d => d.bmi_category
  );

  const heatmapData = [];

  ageOrder.forEach(age => {
    bmiOrder.forEach(bmi => {
      let value = 0;
      const ageMatch = grouped.find(g => g[0] === age);

      if (ageMatch) {
        const bmiMatch = ageMatch[1].find(b => b[0] === bmi);
        if (bmiMatch) value = bmiMatch[1];
      }

      heatmapData.push({
        age_group: age,
        bmi_category: bmi,
        value: value
      });
    });
  });

  const x = d3.scaleBand()
    .domain(bmiOrder)
    .range([margin.left, width - margin.right])
    .padding(0.06);

  const y = d3.scaleBand()
    .domain(ageOrder)
    .range([margin.top, height - margin.bottom])
    .padding(0.06);

  const color = d3.scaleSequential()
    .domain(d3.extent(heatmapData, d => d.value))
    .interpolator(d3.interpolateReds);

  svg.selectAll("rect")
    .data(heatmapData)
    .enter()
    .append("rect")
    .attr("x", d => x(d.bmi_category))
    .attr("y", d => y(d.age_group))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", d => color(d.value))
    .attr("rx", 4)
    .attr("ry", 4)
    .on("mouseover", function(event, d) {
      tooltip
        .style("opacity", 1)
        .html(`Age Group: ${d.age_group}<br>BMI Category: ${d.bmi_category}<br>Avg Risk: ${d.value.toFixed(2)}`);
    })
    .on("mousemove", function(event) {
      tooltip
        .style("left", `${event.pageX + 10}px`)
        .style("top", `${event.pageY - 20}px`);
    })
    .on("mouseout", function() {
      tooltip.style("opacity", 0);
    });

  svg.append("g")
    .attr("transform", `translate(0, ${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("g")
    .attr("transform", `translate(${margin.left}, 0)`)
    .call(d3.axisLeft(y));

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .attr("text-anchor", "middle")
    .text("BMI Category");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .text("Age Group");

  svg.selectAll("text")
    .style("font-size", "12px")
    .style("fill", "#374151");

  svg.selectAll("path,line")
    .style("stroke", "#9ca3af");
}

function drawSleepBar(container, data) {
  const width = 500;
  const height = 420;
  const margin = { top: 50, right: 20, bottom: 70, left: 55 };

  const svg = d3.select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const grouped = d3.rollups(
    data,
    v => d3.mean(v, d => d.risk_index),
    d => d.sleep_category
  );

  const order = ["Low Sleep", "Normal Sleep", "High Sleep"];
  const barData = order.map(cat => {
    const found = grouped.find(d => d[0] === cat);
    return {
      category: cat,
      value: found ? found[1] : 0
    };
  });

  const x = d3.scaleBand()
    .domain(barData.map(d => d.category))
    .range([margin.left, width - margin.right])
    .padding(0.3);

  const y = d3.scaleLinear()
    .domain([0, d3.max(barData, d => d.value) || 1])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const barColor = d3.scaleOrdinal()
    .domain(["Low Sleep", "Normal Sleep", "High Sleep"])
    .range(["#60a5fa", "#34d399", "#f59e0b"]);

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  svg.selectAll(".sleep-bar")
    .data(barData)
    .enter()
    .append("rect")
    .attr("class", "sleep-bar")
    .attr("x", d => x(d.category))
    .attr("y", d => y(d.value))
    .attr("width", x.bandwidth())
    .attr("height", d => height - margin.bottom - y(d.value))
    .attr("fill", d => barColor(d.category))
    .attr("rx", 6)
    .attr("ry", 6)
    .attr("stroke", d => selectedSleepCategory === d.category ? "#111827" : "none")
    .attr("stroke-width", d => selectedSleepCategory === d.category ? 3 : 0)
    .style("cursor", "pointer")
    .on("click", function(event, d) {
      selectedSleepCategory =
        selectedSleepCategory === d.category ? null : d.category;

      drawFilteredView();
    });

  svg.selectAll(".bar-label")
    .data(barData)
    .enter()
    .append("text")
    .attr("class", "bar-label")
    .attr("x", d => x(d.category) + x.bandwidth() / 2)
    .attr("y", d => y(d.value) - 8)
    .attr("text-anchor", "middle")
    .text(d => d.value.toFixed(2));

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .attr("text-anchor", "middle")
    .text("Sleep Category");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 18)
    .attr("text-anchor", "middle")
    .text("Average Risk Index");

  svg.append("text")
    .attr("x", margin.left)
    .attr("y", 20)
    .style("font-size", "12px")
    .style("font-weight", "600")
    .style("fill", "#374151")
    .text("Click a bar to filter the scatter plot");

  const legendData = [
    { label: "Low Sleep: < 6 hrs", color: "#60a5fa" },
    { label: "Normal Sleep: 6–8 hrs", color: "#34d399" },
    { label: "High Sleep: > 8 hrs", color: "#f59e0b" }
  ];

  const legend = svg.append("g")
    .attr("transform", `translate(${width - 190}, 25)`);

  legend.selectAll("rect")
    .data(legendData)
    .enter()
    .append("rect")
    .attr("x", 0)
    .attr("y", (d, i) => i * 20 - 5)
    .attr("width", 10)
    .attr("height", 10)
    .attr("fill", d => d.color);

  legend.selectAll("text")
    .data(legendData)
    .enter()
    .append("text")
    .attr("x", 18)
    .attr("y", (d, i) => i * 20)
    .text(d => d.label)
    .attr("font-size", "12px")
    .attr("alignment-baseline", "middle");

  svg.selectAll("text")
    .style("fill", "#374151");

  svg.selectAll("path,line")
    .style("stroke", "#9ca3af");
}