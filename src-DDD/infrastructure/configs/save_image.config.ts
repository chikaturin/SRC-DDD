import * as fs from "fs";
import * as path from "path";
import sharp from "sharp";

export class ImageService {
  private static URL_SERVER = process.env.URL_SERVER || "http://localhost:6868";
  private static IMAGE_FOLDER =
    process.env.IMAGE_FOLDER ||
    path.join(process.cwd(), "public", "timemark_images");
  private static IMAGE_URL_PATH =
    process.env.IMAGE_URL_PATH || "/public/timemark_images";

  private static ensureDirectory(): void {
    if (!fs.existsSync(this.IMAGE_FOLDER)) {
      fs.mkdirSync(this.IMAGE_FOLDER, { recursive: true });
    }
  }

  private static parseBase64Image(base64Data: string): {
    buffer: Buffer;
    ext: string;
  } {
    try {
      if (base64Data.startsWith("data:")) {
        const headerEnd = base64Data.indexOf(",");
        const header = base64Data.substring(0, headerEnd);
        const payload = base64Data.substring(headerEnd + 1);
        const mimeMatch = /data:(.*?);base64/.exec(header);
        const mime = mimeMatch?.[1] || "image/png";
        const ext = ImageService.mimeToExtension(mime);
        return { buffer: Buffer.from(payload, "base64"), ext };
      }
      return { buffer: Buffer.from(base64Data, "base64"), ext: "png" };
    } catch (error) {
      throw new Error(`Invalid base64 image data: ${error}`);
    }
  }

  private static mimeToExtension(mime: string): string {
    switch (mime) {
      case "image/jpeg":
      case "image/jpg":
        return "jpg";
      case "image/png":
        return "png";
      case "image/webp":
        return "webp";
      case "image/gif":
        return "gif";
      default:
        return "png";
    }
  }

  static async saveBase64AsWebp(
    base64Data: string,
    quality: number = 80,
    filenamePrefix: string = "timemark"
  ): Promise<string> {
    try {
      this.ensureDirectory();
      const { buffer } = this.parseBase64Image(base64Data);
      const webpBuffer = await sharp(buffer).webp({ quality }).toBuffer();
      const filename = `${filenamePrefix}_${Date.now()}.webp`;
      const filePath = path.join(this.IMAGE_FOLDER, filename);
      await fs.promises.writeFile(filePath, webpBuffer);
      return `${this.URL_SERVER}${this.IMAGE_URL_PATH}/${filename}`;
    } catch (error) {
      throw new Error(`Failed to convert and save WEBP image: ${error}`);
    }
  }

  static async saveBufferAsWebp(
    buffer: Buffer,
    quality: number = 80,
    filenamePrefix: string = "timemark"
  ): Promise<string> {
    try {
      this.ensureDirectory();
      const webpBuffer = await sharp(buffer).webp({ quality }).toBuffer();
      const filename = `${filenamePrefix}_${Date.now()}.webp`;
      const filePath = path.join(this.IMAGE_FOLDER, filename);
      await fs.promises.writeFile(filePath, webpBuffer);
      return `${this.URL_SERVER}${this.IMAGE_URL_PATH}/${filename}`;
    } catch (error) {
      throw new Error(`Failed to convert buffer to WEBP: ${error}`);
    }
  }

  static async deleteImage(filename: string): Promise<boolean> {
    try {
      const filePath = path.join(this.IMAGE_FOLDER, filename);
      if (!fs.existsSync(filePath)) return false;
      await fs.promises.unlink(filePath);
      return true;
    } catch (error) {
      throw new Error(`Failed to delete image: ${error}`);
    }
  }

  static async deleteImageByUrl(imageUrl: string): Promise<boolean> {
    const parts = imageUrl.split("/");
    const filename = parts[parts.length - 1];
    if (!filename) return false;
    return this.deleteImage(filename);
  }
}

export const deleteImageByUrl =
  ImageService.deleteImageByUrl.bind(ImageService);
export const saveBase64AsWebp =
  ImageService.saveBase64AsWebp.bind(ImageService);
export const saveBufferAsWebp =
  ImageService.saveBufferAsWebp.bind(ImageService);
