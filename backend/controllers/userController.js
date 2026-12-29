import jsonwebtoken from "jsonwebtoken";
import User from "../models/userModel.js";



export const loginUser = async (req, res) => {
    const {email} = req.body;
    try{
        const userExists = await User.findOne({email});
        if(userExists.status == "disabled"){
            return res.status(403).json({ message: "Contact your teacher" });
        }
       if(userExists.status == "active"){
            const token = jsonwebtoken.sign({
                id: userExists._id,
            }, process.env.JWT_SECRET, { expiresIn: "60d" });
            res.json({ message: "Login successful", 
                token });
        }
    }catch(error){
        res.status(500).json({ message: "Login failed", error: error.message });
    }
};