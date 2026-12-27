const legacyGroups = {headphones:'耳机', coffee:'咖啡', plate:'餐盘', sneakers:'运动鞋'};
for (const product of products) product.subgroup = legacyGroups[product.id];

function addCatalogGroup(category, subgroup, symbol, rows) {
  for (const line of rows.trim().split(/\r?\n/)) {
    const [id, name, spec, base] = line.trim().split('|').map(field => field.trim());
    const amount = Number(base);
    // Illustrative prices only. Rotate the example ordering between products.
    const seed = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
    const shift = seed % 3;
    // Append the fourth sample without changing previous platform prices.
    const dewuSample = Math.round(amount * [96, 99, 102, 104][seed % 4]) / 100;
    const samples = [1, 1.035, 0.97].map(factor => Math.round(amount * factor * 100) / 100);
    products.push({id, name, spec, category, subgroup, symbol,
      prices: samples.slice(shift).concat(samples.slice(0, shift), dewuSample)});
  }
}
