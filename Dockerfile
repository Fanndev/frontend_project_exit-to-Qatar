FROM node:24-alpine AS build-stage
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ARG VITE_API_URL
ARG VITE_ENV_STATUS

ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_ENV_STATUS=${VITE_ENV_STATUS}

RUN npm run build

FROM nginx:stable-alpine

COPY --from=build-stage /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80/tcp

CMD ["nginx", "-g", "daemon off;"]
