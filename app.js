const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/", (req, res) => {
  const great = {
    message : "hello to my api"
  }
  res.status(200)
  res.json(great);
});

app.listen(PORT, () => {
  console.log(`server is running on http://localhost:${PORT}`);
});