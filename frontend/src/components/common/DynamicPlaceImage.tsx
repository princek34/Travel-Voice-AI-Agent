import React, { useState, useEffect, useRef } from "react";
import { fetchDynamicPlacePhoto } from "../../utils/dynamicImageService";
import { getActivityPhotoInfo, getDestinationPhotoInfo } from "../../utils/destinationImages";

interface DynamicPlaceImageProps {
  query: string;
  destination?: string;
  alt: string;
  className?: string;
  fallbackCategory?: string;
  preferredSrc?: string;
  attribution?: string;
  onClick?: () => void;
}

export const DynamicPlaceImage: React.FC<DynamicPlaceImageProps> = ({
  query,
  destination = "",
  alt,
  className = "w-full h-full object-cover",
  fallbackCategory = "",
  preferredSrc,
  attribution,
  onClick,
}) => {
  const getInitialFallback = () =>
    preferredSrc ||
    getActivityPhotoInfo(query, destination, fallbackCategory) ||
    getDestinationPhotoInfo(destination || query).image;

  const [imageUrl, setImageUrl] = useState<string>(getInitialFallback);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const triedFallbackRef = useRef<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    triedFallbackRef.current = false;
    const immediateFallback = getInitialFallback();

    setImageUrl(immediateFallback);
    setIsLoaded(false);

    // Only skip live lookup when the caller passed an already-verified backend image URL
    if (preferredSrc) {
      return () => {
        isMounted = false;
      };
    }

    fetchDynamicPlacePhoto(query, destination, fallbackCategory).then((fetchedUrl) => {
      if (isMounted && fetchedUrl) {
        setImageUrl(fetchedUrl);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [query, destination, fallbackCategory, preferredSrc]);

  return (
    <div
      className={`relative overflow-hidden ${onClick ? "cursor-pointer" : ""}`}
      title={attribution || alt}
      onClick={onClick}
    >
      <img
        src={imageUrl}
        alt={alt}
        className={`${className} transition-all duration-500 ${isLoaded ? "opacity-100 scale-100" : "opacity-90 scale-95"}`}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (triedFallbackRef.current) return;
          triedFallbackRef.current = true;
          const fallback = getDestinationPhotoInfo(destination || query).image;
          if (imageUrl !== fallback) {
            setImageUrl(fallback);
          }
        }}
      />
    </div>
  );
};
