import jwt from "jsonwebtoken";

const protect = (req, res, next) => {
    const authorization = req.headers.authorization;
    const bearerToken =
        authorization?.startsWith("Bearer ")
            ? authorization.split(" ")[1]
            : undefined;
    const token = req.cookies?.token || bearerToken;

    if (!token) {
        return res.status(401).json({ message: "Not authorized, no token" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Not authorized, invalid token" });
    }
}
export default protect;