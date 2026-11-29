import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    googleId: {
        type: String,
    },
    avatar: {
        type: String,
    },
},{
    timestamps: true,
});

const userModel = mongoose.model("user", userSchema);

export default userModel;