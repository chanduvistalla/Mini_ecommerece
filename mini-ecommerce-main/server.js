const express = require('express')
const dotenv = require('dotenv')


dotenv.config()

const { connectDB } = require("./config/db")
const { notFound, errorHandler } = require('./middleware/errorMiddleware')


connectDB();

const app = express();


app.use(express.json())


const userRoutes = require('./routes/userRoutes')
const productRoutes = require('./routes/productRoutes')
const orderRoutes = require('./routes/orderRoutes')


app.use('/api/users', userRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)

app.get('/', (req, res) => {
  res.send("Welcome To mini ecommerce api")
})


app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`server is running on port http://localhost:${PORT}`)
})
