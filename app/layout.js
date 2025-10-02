// app/layout.js
import './globals.css'; // 确保全局CSS（包括Tailwind基础）被引入

// 可以定义元数据
export const metadata = {
  title: '麻将计分系统',
  description: '定制化麻将分数统计工具',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh">
      {/* 确保 body 标签中包含 Tailwind 需要的类，例如 antialiased */}
      <body className="min-h-screen bg-background antialiased">
        {children}
      </body>
    </html>
  );
}
