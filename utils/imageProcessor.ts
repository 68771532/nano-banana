
import { GridType } from "../types";

export async function sliceGridImage(
  base64Image: string, 
  gridType: GridType
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const panels: string[] = [];
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      if (!ctx) {
        reject(new Error("Could not create canvas context"));
        return;
      }

      const rows = gridType === '2x2' ? 2 : 3;
      const cols = gridType === '2x2' ? 2 : 3;

      const panelWidth = img.width / cols;
      const panelHeight = img.height / rows;

      canvas.width = panelWidth;
      canvas.height = panelHeight;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img,
            c * panelWidth,
            r * panelHeight,
            panelWidth,
            panelHeight,
            0,
            0,
            panelWidth,
            panelHeight
          );
          panels.push(canvas.toDataURL("image/png"));
        }
      }
      resolve(panels);
    };
    img.onerror = reject;
    img.src = base64Image;
  });
}
