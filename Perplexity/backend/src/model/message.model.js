import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
    {
        chat: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Chat',
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        role: {
            type: String,
            enum: [ 'user', 'ai' ],
            required: true,
        },
        sources: {
            type: [
                {
                    _id: false,
                    title: { type: String, trim: true },
                    url: { type: String, trim: true },
                },
            ],
            default: undefined,
        },
    },
    { timestamps: true }
);

messageSchema.index({ chat: 1, createdAt: 1 });

const messageModel = mongoose.model('Message', messageSchema);

export default messageModel;