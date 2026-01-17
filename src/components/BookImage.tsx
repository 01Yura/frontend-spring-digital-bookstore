import React, { useState } from "react";
import { booksApi } from "../api/books";
import "./BookImage.css";

interface BookImageProps {
  bookId: number;
  alt: string;
  className?: string;
}

// Data URL для placeholder (прозрачный PNG 1x1)
const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjVmNSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiIGZvbGwtb3BhY2l0eT0iMC41IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gSW1hZ2U8L3RleHQ+PC9zdmc+";

export const BookImage: React.FC<BookImageProps> = ({
  bookId,
  alt,
  className = "",
}) => {
  const [imageSrc, setImageSrc] = useState(booksApi.getBookImageUrl(bookId));
  const [hasError, setHasError] = useState(false);

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      setImageSrc(PLACEHOLDER_IMAGE);
    }
  };

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={`book-image ${className}`}
      onError={handleError}
      loading="lazy"
    />
  );
};
