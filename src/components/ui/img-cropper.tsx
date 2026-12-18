"use client";

import * as React from "react";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop,
} from "react-image-crop";
import { CropIcon, TrashIcon, ImageIcon } from "lucide-react";
import { T, useTr } from "@/lib/i18n";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/file";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { TypographyH3 } from "./typography/h3";
import "react-image-crop/dist/ReactCrop.css";

interface ImageCropperFormFieldProps {
  form: any; // Your form instance
  name: string; // Field name (e.g., "file")
  label?: string; // Form label
  className?: string;
  /** Existing image URL to show as the initial preview (e.g. when editing). */
  initialPreviewUrl?: string;
  /** A small thumbnail and a button instead of the big drop zone. */
  compact?: boolean;
}

/** Matches ACCEPTED_IMAGE_TYPES and the server's 10 MB limit. */
const ACCEPTED_HINT = "PNG, JPG, WebP or SVG, up to 10 MB";

export function ImageCropperFormField({
  form,
  name,
  label = "Upload Image",
  className = "",
  initialPreviewUrl = "",
  compact = false,
}: ImageCropperFormFieldProps) {
  const tr = useTr();
  const aspect = 1;

  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [crop, setCrop] = React.useState<Crop>();
  const [croppedImageUrl, setCroppedImageUrl] = React.useState<string>("");
  const [originalImageUrl, setOriginalImageUrl] = React.useState<string>("");
  const [previewUrl, setPreviewUrl] = React.useState<string>(initialPreviewUrl);

  // Seed the preview with the existing image when it arrives/changes and the
  // user hasn't picked a new file yet.
  React.useEffect(() => {
    setPreviewUrl((current) => (current ? current : initialPreviewUrl));
  }, [initialPreviewUrl]);

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    if (aspect) {
      const { width, height } = e.currentTarget;
      setCrop(centerAspectCrop(width, height, aspect));
    }
  }

  function onCropComplete(crop: PixelCrop) {
    if (imgRef.current && crop.width && crop.height) {
      const croppedImageUrl = getCroppedImg(imgRef.current, crop);
      setCroppedImageUrl(croppedImageUrl);
    }
  }

  function getCroppedImg(image: HTMLImageElement, crop: PixelCrop): string {
    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;

    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.imageSmoothingEnabled = false;

      ctx.drawImage(
        image,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width * scaleX,
        crop.height * scaleY,
      );
    }

    return canvas.toDataURL("image/png", 1.0);
  }

  // Convert data URL to File object
  function dataURLtoFile(dataurl: string, filename: string): File {
    const arr = dataurl.split(",");
    const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  }

  function onCrop(onChange: (file: File) => void) {
    try {
      if (croppedImageUrl) {
        const croppedFile = dataURLtoFile(croppedImageUrl, "cropped-image.png");
        onChange(croppedFile);
        setPreviewUrl(croppedImageUrl);
        setDialogOpen(false);
      }
    } catch (error) {
      console.error("Error cropping image:", error);
      alert("Something went wrong!");
    }
  }

  function handleFileSelect(
    event: React.ChangeEvent<HTMLInputElement>,
    onChange: (file: File) => void,
  ) {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setOriginalImageUrl(url);
      setPreviewUrl(url);
      setCroppedImageUrl(""); // Reset cropped image when new file is selected
      onChange(file);
      // The big drop zone opened the crop dialog on click; the compact one opens it once there is a picture.
      if (compact) setDialogOpen(true);
    }
    // Reset the input value to allow selecting the same file again
    event.target.value = "";
  }

  function handleImageClick(currentFile: File | null) {
    if (currentFile) {
      setDialogOpen(true);
    } else {
      fileInputRef.current?.click();
    }
  }

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field: { value, onChange, ...fieldProps } }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <div>
              <input
                {...fieldProps}
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(",")}
                onChange={(e) => handleFileSelect(e, onChange)}
                className="hidden"
              />

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                {compact ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={tr(previewUrl ? "Change picture" : "Add picture")}
                      onClick={() => handleImageClick(value)}
                      className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border bg-muted/40 hover:bg-muted/70"
                    >
                      {previewUrl ? (
                        <img src={previewUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <ImageIcon strokeWidth={1.5} className="size-6 text-muted-foreground" />
                      )}
                    </button>
                    <div className="flex min-w-0 flex-col items-start gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                        <T>{previewUrl ? "Change picture" : "Add picture"}</T>
                      </Button>
                      <span className="text-xs text-muted-foreground"><T>{ACCEPTED_HINT}</T></span>
                    </div>
                  </div>
                ) : (
                <DialogTrigger asChild>
                  <div
                    onClick={() => handleImageClick(value)}
                    className="relative bg-muted/40 hover:bg-muted/70 border-2 border-border hover:border-muted-foreground/40 border-dashed rounded-xl w-[300px] h-[300px] transition-colors cursor-pointer"
                  >
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="rounded-xl w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col justify-center items-center h-full text-muted-foreground">
                        <ImageIcon strokeWidth={1.5} className="mb-2 w-8 h-8" />
                        <span className="font-medium text-sm">
                          <T>Click to upload POS icon</T>
                        </span>
                        <span className="text-muted-foreground/70 text-xs">
                          <T>{ACCEPTED_HINT}</T>
                        </span>
                      </div>
                    )}

                    {previewUrl && (
                      <div className="group absolute inset-0 flex justify-center items-center rounded-xl transition-all duration-300">
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 rounded-xl transition-colors" />
                        <div className="z-10 relative bg-white opacity-0 group-hover:opacity-100 shadow-xl p-3 rounded-full scale-90 group-hover:scale-100 transition-all duration-200">
                          <CropIcon className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                </DialogTrigger>
                )}

                <DialogContent className="gap-0 p-0 max-w-2xl">
                  <div className="p-6 size-full">
                    <TypographyH3><T>Crop picture</T></TypographyH3>
                    {originalImageUrl && (
                      <div className="mt-2 p-2 bg-border rounded-sm">
                        <ReactCrop
                          crop={crop}
                          onChange={(_, percentCrop) => setCrop(percentCrop)}
                          onComplete={(c) => onCropComplete(c)}
                          aspect={aspect}
                          className="w-full"
                        >
                          <img
                            ref={imgRef}
                            className="max-w-full max-h-96 object-contain"
                            alt="Image to crop"
                            src={originalImageUrl}
                            onLoad={onImageLoad}
                          />
                        </ReactCrop>
                      </div>
                    )}
                  </div>
                  <DialogFooter className="justify-center p-6 pt-0">
                    <DialogClose asChild>
                      <Button
                        size="sm"
                        type="reset"
                        className="w-fit"
                        variant="outline"
                        onClick={() => {
                          onChange(null);
                          setPreviewUrl("");
                          setOriginalImageUrl("");
                          setCroppedImageUrl("");
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                      >
                        <TrashIcon className="mr-1.5 size-4" />
                        <T>Remove</T>
                      </Button>
                    </DialogClose>
                    <Button
                      type="button"
                      size="sm"
                      className="w-fit"
                      onClick={() => onCrop(onChange)}
                    >
                      <CropIcon className="mr-1.5 size-4" />
                      <T>Crop</T>
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

// Helper function to center the crop
export function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
): Crop {
  return centerCrop(
    makeAspectCrop(
      {
        unit: "%",
        width: 50,
        height: 50,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  );
}
