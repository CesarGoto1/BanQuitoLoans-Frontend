# Se construye con contexto en PROYECTOP2 (ver plataforma/docker-compose.yml),
# porque el chatbot se toma del código del Asistente RAG.
FROM node:22-alpine AS construccion
WORKDIR /app/frontend-banquito
COPY frontend-banquito/package*.json ./
RUN npm install --no-audit --no-fund
COPY frontend-banquito/ ./
COPY RAG/BanQuitoLoans-AsistenteRag/frontend/src /app/RAG/BanQuitoLoans-AsistenteRag/frontend/src
RUN npm run build

FROM nginx:1.27-alpine
COPY frontend-banquito/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=construccion /app/frontend-banquito/dist /usr/share/nginx/html
# URL del gateway Kong (en la nube: la URL interna de Kong)
ENV GATEWAY_URL=http://kong:8000
EXPOSE 80
