import React, { useState, useEffect, useRef } from "react";
import { fetchDynamicPlacePhoto } from "../../utils/dynamicImageService";
import { makeNeutralPlaceholder } from "../../utils/destinationImages";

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
  const neutralFallback = makeNeutralPlaceholder(query || destination || alt, fallbackCategory || "city");

  const [imageUrl, setImageUrl] = useState<string>(preferredSrc || neutralFallback);
  const [isLoading, setIsLoading] = useState<boolean>(!preferredSrc);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const triedFallbackRef = useRef<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    triedFallbackRef.current = false;

    if (preferredSrc && preferredSrc.startsWith("http")) {
      setImageUrl(preferredSrc);
      setIsLoading(false);
      setIsLoaded(false);
      return () => {
        isMounted = false;
      };
    }

    setImageUrl(neutralFallback);
    setIsLoading(true);
    setIsLoaded(false);

    fetchDynamicPlacePhoto(query, destination, fallbackCategory)
      .then((fetchedUrl) => {
        if (!isMounted) return;
        if (fetchedUrl) {
          setImageUrl(fetchedUrl);
        } else {
          setImageUrl(neutralFallback);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [query, destination, fallbackCategory, preferredSrc, neutralFallback]);

  const isNeutral = imageUrl.startsWith("data:image/svg+xml");

  return (
    <div
      className={`relative overflow-hidden bg-bg-elevated ${onClick ? "cursor-pointer" : ""}`}
      title={attribution || alt}
      onClick={onClick}
    >
      {isLoading && isNeutral && (
        <div className="absolute inset-0 bg-gradient-to-r from-bg-elevated via-bg-surface to-bg-elevated animate-pulse z-0" />
      )}
      <img
        src={imageUrl}
        alt={alt}
        className={`${className} transition-opacity duration-500 ${isLoaded || isNeutral ? "opacity-100" : "opacity-0"}`}
        loading="lazy"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (triedFallbackRef.current) return;
          triedFallbackRef.current = true;
          setImageUrl(neutralFallback);
          setIsLoading(false);
          setIsLoaded(true);
        }}
      />
    </div>
  );
};
