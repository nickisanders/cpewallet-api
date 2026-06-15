ARG nodeVersion=22.14.0
ARG baseSystem=bullseye-slim

FROM docker.io/library/node:${nodeVersion}-${baseSystem} as build
WORKDIR /usr/src/app
COPY package*.json ./
RUN yarn install
COPY . .
RUN yarn build

FROM docker.io/library/node:${nodeVersion}-${baseSystem}
LABEL maintainer="Pando Engineering"
RUN apt-get update -y \
  && apt-get install -y tini \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/* 
WORKDIR /usr/src/app
COPY package*.json ./
RUN yarn install \
  && yarn cache clean --force
COPY . .
COPY --from=build /usr/src/app/dist ./dist
# ENV NODE_ENV=production
# EXPOSE 3000
ENTRYPOINT ["tini", "node", "dist/main"]
