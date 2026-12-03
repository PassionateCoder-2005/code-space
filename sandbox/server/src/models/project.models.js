import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
    user:{
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    projectName: {
        type: String,
        default: 'Untitled Project',
    },
});

const projectModel = mongoose.model('project', projectSchema);
export default projectModel;