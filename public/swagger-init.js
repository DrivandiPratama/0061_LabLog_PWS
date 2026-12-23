window.onload = () => {
  window.ui = SwaggerUIBundle({
    url: "/openapi.json", dom_id: "#swagger-ui",
    deepLinking: true, docExpansion: "none", filter: true,
    validatorUrl: null, persistAuthorization: false,
    defaultModelsExpandDepth: -1
  });
};
