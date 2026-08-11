import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Разрешает открывать dev-сервер с телефона по локальному IP (без этого
  // Next.js в dev-режиме блокирует все запросы не с localhost — вход не срабатывал).
  allowedDevOrigins: ["192.168.0.104", "192.168.0.114"],
  experimental: {
    serverActions: {
      // По умолчанию у Server Actions лимит запроса 1 МБ — фото паспорта
      // (особенно с телефона, в base64) в него не помещается.
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
