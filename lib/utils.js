import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * 将 JavaScript 对象导出为 JSON 文件。
 * @param {object} data - 要导出的数据对象
 * @param {string} filename - 文件名 (不包含 .json)
 */
export const exportJson = (data, filename) => {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.json`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};


/**
 * 从文件输入中读取 JSON 文件内容。
 * @param {File} file - 用户选择的 File 对象
 * @returns {Promise<object>} 解析后的 JSON 数据
 */
export const importJson = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        resolve(data);
      } catch (e) {
        reject(new Error("文件解析失败，请确保文件是有效的 JSON 格式。"));
      }
    };
    
    reader.onerror = (error) => {
      reject(new Error("文件读取失败。"));
    };
    
    reader.readAsText(file);
  });
};
