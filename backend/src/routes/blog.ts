import { PrismaClient } from "@prisma/client/edge";
import { withAccelerate } from "@prisma/extension-accelerate";
import { createBlogInput, updateBlogInput } from "@ram77777/medium-common";
import { Hono, MiddlewareHandler } from "hono";
import { Jwt } from "hono/utils/jwt";

export const blogRouter = new Hono<{
    Bindings: {
        DATABASE_URL: string
        JWT_SECRET_KEY: string
    },
    Variables: {
        jwtPayload: string,
    }
}>();



export const authMiddleware: MiddlewareHandler = async (c, next) => {
    const authHeader = c.req.header('authorization'); // lowercase

    if (!authHeader) {
        return c.json({ error: 'Authorization header missing' }, 401);
    }

    const [type, token] = authHeader.trim().split(' ');

    if (type !== 'Bearer' || !token) {
        return c.json({ error: 'Invalid authorization format' }, 401);
    }

    try {
        const payload = await Jwt.verify(token, c.env.JWT_SECRET_KEY);

        if (!payload) {
            return c.json({ error: 'Unauthorized' }, 401);
        }

        c.set('jwtPayload', payload.user_id);
        await next();
    } catch (err) {
        console.error('JWT verification failed:', err);
        return c.json({ error: 'Unauthorized' }, 401);
    }
};

blogRouter.use("/*", authMiddleware);


blogRouter.post("/", async (c) => {
    const post = await c.req.json();

    const { success } = createBlogInput.safeParse(post);
    if (!success) {
        return c.json({ "error": "incorrect input" }, 400)
    }

    const prisma = new PrismaClient({
        datasourceUrl: c.env.DATABASE_URL,
    }).$extends(withAccelerate())

    try {
        const user_id = c.get('jwtPayload');
        //extract blog info from body 
        //create blog post corresponding to the given user id .



        const blog = await prisma.post.create({
            data: {
                title: post.title,
                content: post.content,
                published: post.isPublished,
                authorId: user_id.toString(),
            }
        })

        if (!blog) {
            return c.json({ "error": "couldn't create post" }, 400);
        }

        return c.json({ "message": "create post successfully" });
    } catch (error) {
        console.log(error);
        return c.json({ "error": "couldn't create post" }, 400);
    }


})

blogRouter.put("/", async (c) => {
    const post = await c.req.json();
    const { success } = updateBlogInput.safeParse(post);
    
    if (!success) {
        return c.json({ "error": "incorrect input" }, 400)
    }

    const prisma = new PrismaClient({
        datasourceUrl: c.env.DATABASE_URL,
    }).$extends(withAccelerate())

    try {
        //extract blog info from body 
        //create blog post corresponding to the given user id .


        const blog = await prisma.post.update({
            where: {
                id: post.id,
            },
            data: {
                title: post.title,
                content: post.content,
                published: post.isPublished,
            }
        })

        if (!blog) {
            return c.json({ "error": "couldn't update post" }, 400);
        }

        return c.json({ "message": "updated post successfully" });
    } catch (error) {
        console.log(error);
        return c.json({ "error": "couldn't update post" }, 400);
    }
})



blogRouter.get("/bulk", async (c) => {
    const prisma = new PrismaClient({
        datasourceUrl: c.env.DATABASE_URL,
    }).$extends(withAccelerate())

    try {

        const posts = await prisma.post.findMany({
            select:{
                content:true,
                title:true,
                id:true,
                author:{
                    select:{
                        name:true
                    }
                }
            }
        });
        console.log(posts);

        if (!posts) {
            return c.json({ "error": "couldn't find posts" }, 404);
        }

        return c.json(posts, 200);

    } catch (error) {
        console.log(error);
        return c.json({ "error": "couldn't find posts" }, 404);
    }
})




blogRouter.get("/:id", async (c) => {
    const prisma = new PrismaClient({
        datasourceUrl: c.env.DATABASE_URL,
    }).$extends(withAccelerate())

    try {
        const blog = await prisma.post.findUnique({
            where: {
                id: c.req.param('id'),
            },
            select:{
                title:true,
                content:true,
                author:{
                    select:{
                        name:true
                    }
                }
            }
        })

        if (!blog) {
            return c.json({ "error": "couldn't find post" }, 404);
        }

        return c.json({ blog }, 200);
    } catch (error) {
        console.log(error);
        return c.json({ "error": "couldn't find post" }, 404);
    }
})
