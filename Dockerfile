# Se construye con contexto en la raíz del workspace (ver BanQuitoLoans-Plataforma/docker-compose.yml),
# porque el chatbot se toma del código del Asistente RAG.
FROM node:22-alpine AS construccion
WORKDIR /app/BanQuitoLoans-Frontend
COPY BanQuitoLoans-Frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY BanQuitoLoans-Frontend/ ./
COPY BanQuitoLoans-Frontend/package.json RA[G]/BanQuitoLoans-AsistenteRag/frontend/sr[c] /app/RAG/BanQuitoLoans-AsistenteRag/frontend/src/
RUN npm run build

FROM nginx:1.27-alpine
COPY BanQuitoLoans-Frontend/nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=construccion /app/BanQuitoLoans-Frontend/dist /usr/share/nginx/html
# URL del gateway Kong (en la nube: la URL interna de Kong)
ENV GATEWAY_URL=http://kong:8000
EXPOSE 80
