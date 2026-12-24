FROM node:26-alpine

WORKDIR /app

COPY ./ikerocio/package*.json /app/

RUN npm install

COPY ./ikerocio /app/

#RUN npm test
#RUN npm run build
#RUN npm run build:css

EXPOSE 3000

CMD ["npm", "run", "dev"]