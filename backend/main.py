import os
import json
import base64
import io
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image, ImageOps, ImageEnhance

load_dotenv()

app = FastAPI(title="GlowUp — AI Hairstyle Try-On Server")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY environment variable is missing.")
    return genai.Client(api_key=api_key)

class GlowUpRequest(BaseModel):
    image: str  # Base64 data URL
    preset: str # 'bangs' | 'pixie' | 'waves' | 'buzz'

class StylistReview(BaseModel):
    stylistName: str = Field(description="The name of the stylist, e.g., Vivian")
    commentary: str = Field(description="A sassy, playful, or matching style commentary about the user's new look")
    vibeScore: int = Field(description="Rating from 1 to 10 based on how bold or stylish the look is")

def apply_premium_studio_filter(base64_img: str, preset: str) -> str:
    # Fallback filter method
    if "," in base64_img:
        header, base64_img = base64_img.split(",", 1)
    
    img_data = base64.b64decode(base64_img)
    img = Image.open(io.BytesIO(img_data))
    img = ImageOps.exif_transpose(img)
    
    # Enhance image
    enhancer = ImageEnhance.Brightness(img)
    img = enhancer.enhance(1.05)
    
    enhancer = ImageEnhance.Color(img)
    img = enhancer.enhance(1.1)
    
    enhancer = ImageEnhance.Contrast(img)
    img = enhancer.enhance(1.08)

    if preset == 'bangs':
        r, g, b = img.convert('RGB').split()
        r = r.point(lambda i: i * 1.05)
        b = b.point(lambda i: i * 0.95)
        img = Image.merge('RGB', (r, g, b))
    elif preset == 'pixie':
        r, g, b = img.convert('RGB').split()
        r = r.point(lambda i: i * 0.95)
        b = b.point(lambda i: i * 1.05)
        img = Image.merge('RGB', (r, g, b))
    elif preset == 'waves':
        r, g, b = img.convert('RGB').split()
        r = r.point(lambda i: i * 1.1)
        g = g.point(lambda i: i * 1.02)
        b = b.point(lambda i: i * 0.9)
        img = Image.merge('RGB', (r, g, b))
    elif preset == 'buzz':
        img = ImageOps.autocontrast(img, cutoff=2)
        enhancer = ImageEnhance.Contrast(img)
        img = enhancer.enhance(1.2)

    buffered = io.BytesIO()
    img.save(buffered, format="JPEG", quality=90)
    img_str = base64.b64encode(buffered.getvalue()).decode('utf-8')
    return f"data:image/jpeg;base64,{img_str}"

@app.post("/api/glowup")
async def process_glowup(request: GlowUpRequest):
    try:
        preset_name = request.preset.lower()
        if preset_name not in ['bangs', 'pixie', 'waves', 'buzz']:
            raise HTTPException(status_code=400, detail="Invalid preset selected.")

        client = get_gemini_client()
        
        # 1. Generate the review text using gemini-2.5-flash
        prompt = f"""
        You are 'Vivian', a sassy, ultra-chic boutique stylist. 
        A client just tried on a virtual '{preset_name}' hairstyle.
        Provide a short, sassy review card response. 
        It must be funny, positive but stylishly opinionated, and have character.
        Format your response as a valid JSON object matching the requested schema.
        """
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=StylistReview,
                temperature=0.85
            )
        )
        review_data = json.loads(response.text)

        # 2. Call gemini-2.5-flash-image for real image-to-image hairstyle try-on
        # Extract base64 image data and convert to PIL Image
        base64_img = request.image
        if "," in base64_img:
            header, base64_img = base64_img.split(",", 1)
        img_data = base64.b64decode(base64_img)
        input_image = Image.open(io.BytesIO(img_data))
        input_image = ImageOps.exif_transpose(input_image)

        # Resize image for speed and limits (e.g., max 768x768)
        input_image.thumbnail((768, 768))

        # Generate prompt for hairstyle transfer
        prompt_map = {
            "bangs": "Add a realistic hairstyle with bangs to the person in the photo. Keep their face and expression identical. Only edit the hair.",
            "pixie": "Give the person in the photo a chic, realistic pixie cut hairstyle. Keep their face and expression identical. Only edit the hair.",
            "waves": "Give the person in the photo a long romantic waves hairstyle. Keep their face and expression identical. Only edit the hair.",
            "buzz": "Give the person in the photo a clean buzz cut hairstyle. Keep their face and expression identical. Only edit the hair."
        }
        image_prompt = prompt_map.get(preset_name, "Change the hairstyle of the person in the photo. Keep the face identical.")

        try:
            image_response = client.models.generate_content(
                model="gemini-2.5-flash-image",
                contents=[input_image, image_prompt],
            )
            
            # Find the inline image data in candidates
            transformed_base64 = None
            for part in image_response.candidates[0].content.parts:
                if part.inline_data:
                    image_bytes = part.inline_data.data
                    img_str = base64.b64encode(image_bytes).decode('utf-8')
                    transformed_base64 = f"data:image/jpeg;base64,{img_str}"
                    break
            
            if not transformed_base64:
                raise ValueError("Model didn't return image data.")
                
        except Exception as img_err:
            print(f"Image generation failed, using fallback filter: {img_err}")
            transformed_base64 = apply_premium_studio_filter(request.image, preset_name)

        return {
            "originalImage": request.image,
            "transformedImage": transformed_base64,
            "review": {
                "stylistName": review_data.get("stylistName", "Vivian"),
                "commentary": review_data.get("commentary", "Fabulous choice, darling!"),
                "vibeScore": review_data.get("vibeScore", 9)
            }
        }

    except Exception as e:
        print(f"Error processing GlowUp request: {e}")
        fallback_commentary = {
            "bangs": "Bangs? High maintenance, but honey, they frame those gorgeous eyes perfectly! 9/10 drama.",
            "pixie": "Bold, brave, and absolutely stunning. A chic statement that screams confidence! 9.5/10.",
            "waves": "Long romantic waves. It's giving main character energy on a summer holiday! 8.5/10.",
            "buzz": "Buzz cut! Extremely daring. You are a trendsetter, not a follower. 10/10."
        }.get(request.preset, "A spectacular choice, darling!")
        
        fallback_rating = {
            "bangs": 9,
            "pixie": 9,
            "waves": 8,
            "buzz": 10
        }.get(request.preset, 9)

        try:
            transformed_img = apply_premium_studio_filter(request.image, request.preset)
        except:
            transformed_img = request.image

        return {
            "originalImage": request.image,
            "transformedImage": transformed_img,
            "review": {
                "stylistName": "Vivian",
                "commentary": fallback_commentary,
                "vibeScore": fallback_rating
            }
        }

@app.get("/api/health")
async def health():
    return {"status": "glowing"}

# Mount Static Files last
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
if os.path.exists(frontend_dir):
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
