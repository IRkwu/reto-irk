import { useState } from "react";
import { STAGE_WIDTH } from "../utils/overlayLayout.js";

const STORAGE_KEY = "reto-irk-obs-image";

function readImage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeImage(image) {
  try {
    if (image) {
      localStorage.setItem(STORAGE_KEY, image);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, STAGE_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function useOwnImage() {
  const [image, setImage] = useState(readImage);

  async function chooseImage(file) {
    try {
      const next = await shrinkImage(file);
      setImage(next);
      if (!storeImage(next)) {
        storeImage(null);
      }
      return true;
    } catch {
      return false;
    }
  }

  function removeImage() {
    setImage(null);
    storeImage(null);
  }

  return { image, chooseImage, removeImage };
}
