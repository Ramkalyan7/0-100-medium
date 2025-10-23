import { Hono } from 'hono'
import { userRouter } from './routes/user';
import { blogRouter } from './routes/blog';
import { withAccelerate } from '@prisma/extension-accelerate';




const app = new Hono();

app.route("/api/v1/user",userRouter);
app.route("/api/v1/blog",blogRouter);



export default app
