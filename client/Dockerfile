FROM nginx/nginx-unprivileged:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY index.html /usr/share/nginx/html/
    
COPY  app.js styles.css  environment-banner.js /usr/share/nginx/html/static/

EXPOSE 8080




