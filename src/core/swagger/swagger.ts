import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { Router } from "express";
import { join } from "path";

export function setupSwagger(app: Router) {
  const options = {
    definition: {
      openapi: "3.0.0",
      info: {
        title: "E-commerce Orders API",
        version: "1.0.0",
      },
      servers: [{ url: "http://localhost:3000" }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
    apis: [
      join(process.cwd(), "dist/modules/**/infra/http/*.js"),
      join(process.cwd(), "dist/modules/**/infra/http/*.schema.js"),
      join(process.cwd(), "src/modules/**/infra/http/*.ts"),
      join(process.cwd(), "src/modules/**/infra/http/*.schema.ts"),
    ],
  };

  const swaggerSpec = swaggerJsdoc(options);

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  console.log("Swagger docs available at /docs");
}
