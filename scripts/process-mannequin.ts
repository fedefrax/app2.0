import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

const REMOVE_BG_API_KEY = process.env.REMOVE_BG_API_KEY;

if (!REMOVE_BG_API_KEY) {
  console.error('❌ REMOVE_BG_API_KEY not found in environment variables');
  process.exit(1);
}

async function removeMannequinBackground() {
  const inputPath = path.join(process.cwd(), 'attached_assets', 'swyi41sj_1760358862630.jpg');
  const outputPath = path.join(process.cwd(), 'attached_assets', 'mannequin-no-bg.png');

  console.log('🎨 Processing mannequin image...');
  console.log('📁 Input:', inputPath);

  try {
    const imageBuffer = fs.readFileSync(inputPath);
    const base64Image = imageBuffer.toString('base64');

    const response = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: {
        'X-Api-Key': REMOVE_BG_API_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_file_b64: base64Image,
        size: 'auto',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`remove.bg API error: ${error}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(outputPath, buffer);

    console.log('✅ Background removed successfully!');
    console.log('📁 Output:', outputPath);
    console.log('💾 File size:', (buffer.length / 1024).toFixed(2), 'KB');
  } catch (error) {
    console.error('❌ Error removing background:', error);
    process.exit(1);
  }
}

removeMannequinBackground();
