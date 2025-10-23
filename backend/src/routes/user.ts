import { PrismaClient } from "@prisma/client/edge";
import { withAccelerate } from "@prisma/extension-accelerate";
import { signinInput, signupInput } from "@ram77777/medium-common";
import { Hono } from "hono";
import { Jwt } from "hono/utils/jwt";

export const userRouter = new Hono<{
    Bindings: {
        DATABASE_URL: string
        JWT_SECRET_KEY: string
    }
}>();


userRouter.post("/signup", async (c) => {
    const body = await c.req.json();
    const { success } = signupInput.safeParse(body);
    if (!success) {
        return c.json({ "error": "incorrect input" }, 400)
    }

    try {
        const prisma = new PrismaClient({
            datasourceUrl: c.env.DATABASE_URL,
        }).$extends(withAccelerate())



        const user = await prisma.user.create({
            data: {
                email: body.email,
                name: body.name,
                password: body.password,
            }
        })
        //todo : hash the password
        if (!user) {
            return c.json({ "error": "could not create user" }, 400)
        }
        const jwtPayload = {
            user_id: user.id,
        }


        const jwtToken = await Jwt.sign(jwtPayload, c.env.JWT_SECRET_KEY);

        return c.json({ jwtToken }, 201);
    } catch (error) {
        console.log(error)
        c.json({ "error": "could not create user" }, 400)
    }
})

userRouter.post("/signin", async (c) => {
    const body = await c.req.json();
    const { success } = signinInput.safeParse(body);
    if (!success) {
        return c.json({ "error": "incorrect input" }, 400)
    }
    const prisma = new PrismaClient({
        datasourceUrl: c.env.DATABASE_URL,
    }).$extends(withAccelerate())

    try {

        const user = await prisma.user.findFirst({
            where: {
                email: body.email,
                password: body.password
            }
        })

        if (user) {
            const jwtPayload = {
                user_id: user.id,
            }
            const jwtToken = await Jwt.sign(jwtPayload, c.env.JWT_SECRET_KEY);
            return c.json({ jwtToken });
        } else {
            return c.json({ "error": "user not found" }, 404)
        }
    } catch (error) {
        console.log(error)
        c.status(403);
        c.json({ "error": "error while signing in" })
    }
})
