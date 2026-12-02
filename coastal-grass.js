// Meadow coverage is measured in illustration coordinates so the same ridge
// and path remain pinned when object-fit crops the picture on a phone.
function createMeadowMask(image) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round(640 * image.naturalHeight / image.naturalWidth);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ridge = [[0,.63],[.2,.64],[.43,.63],[.56,.56],[.655,.40],[.82,.35],[.87,.295],[.94,.317],[1,.359]];
  const trail = [[.70,1,.028],[.745,.89,.023],[.79,.78,.016],[.818,.72,.014],[.865,.654,.010],[.856,.60,.009],[.873,.535,.007],[.90,.49,.006],[.925,.456,.004],[.897,.40,.003],[.886,.37,.002],[.897,.335,.001]];
  let edge = 0;
  for (let x = 0; x < canvas.width; x++) {
    const u = x / (canvas.width - 1);
    while (edge < ridge.length - 2 && u > ridge[edge + 1][0]) edge++;
    const [ax, ay] = ridge[edge], [bx, by] = ridge[edge + 1];
    const skyline = ay + (by - ay) * (u - ax) / (bx - ax);
    for (let y = 0; y < canvas.height; y++) {
      const v = y / canvas.height;
      const i = (x + y * canvas.width) * 4;
      const [r,g,b] = pixels.data.subarray(i,i + 3);
      // Blue water, white chalk and pale stones have little yellow-green chroma.
      const greens = Math.min(1, Math.max(0, (g - b - 5) / 27));
      let weight = greens * Math.min(1, Math.max(0, (v - skyline) * 62));
      for (let k = 1; weight && k < trail.length; k++) {
        const a = trail[k-1], end = trail[k];
        if (v > a[1] || v < end[1]) continue;
        const f = (v - a[1]) / (end[1] - a[1]);
        const center = a[0] + (end[0] - a[0]) * f;
        const radius = a[2] + (end[2] - a[2]) * f;
        const dirt = Math.max(0, Math.min(1, (r - g + 1) / 12));
        weight *= 1 - dirt * Math.min(1, Math.max(0, (1.4 - Math.abs(u-center)/radius)*3));
      }
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = Math.round(weight*255);
    }
  }
  ctx.putImageData(pixels,0,0);
  return { canvas, sample(u,v) {
    const x = Math.min(canvas.width-1,Math.max(0,Math.floor(u*canvas.width)));
    const y = Math.min(canvas.height-1,Math.max(0,Math.floor(v*canvas.height)));
    return pixels.data[(x+y*canvas.width)*4]/255;
  }};
}
