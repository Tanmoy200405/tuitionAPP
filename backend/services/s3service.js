import express from "express";
import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../config/s3.js";

const s3Router = express.Router();

// 1. Generate a temporary URL to UPLOAD directly from React
s3Router.post("/presigned-upload", async (req, res) => {
  try {
    const { fileName, fileType } = req.body;
    const fileKey = `uploads/${Date.now()}-${fileName}`;

    const command = new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileKey,
      ContentType: fileType,
    });

    // URL expires in 60 seconds
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 60 });

    res.status(200).json({ uploadUrl, fileKey });
  } catch (error) {
    res.status(500).json({ error: "Could not generate upload URL" });
  }
});

// 2. Generate a temporary URL to VIEW a private file
s3Router.get("/presigned-view", async (req, res) => {
  try {
    const { fileKey } = req.query; // Retrieve the key saved in MongoDB

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileKey,
    });

   
    const viewUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });

    res.status(200).json({ viewUrl });
  } catch (error) {
    res.status(500).json({ error: "Could not generate view URL" });
  }
});

export default s3Router;
