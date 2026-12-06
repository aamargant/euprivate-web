# syntax=docker/dockerfile:1
# euprivate.eu — build estático con Vite, servido por nginx detrás de Traefik

FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Las variables PUBLIC_* se incrustan en el HTML/JS durante el build (ver .env.example).
ARG PUBLIC_FORM_ENDPOINT=""
ARG PUBLIC_ANALYTICS_SRC=""
ARG PUBLIC_ANALYTICS_SITE=""
ARG PUBLIC_BOOKING_URL=""
# 1 = publicar aunque src/data/site.ts tenga marcadores "[...]" (ver vite.config.ts).
ARG ALLOW_PLACEHOLDERS="0"
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -qO- http://127.0.0.1/robots.txt >/dev/null || exit 1
