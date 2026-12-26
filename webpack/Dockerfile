FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

# Install dependencies
RUN npm install

# Copy webpack configuration
COPY webpack.config.js .

CMD ["npm", "run", "debug"]