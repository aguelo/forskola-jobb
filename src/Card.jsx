import { useEffect, useRef } from "react";

export default function Card({ isSelected, onSelect, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (isSelected) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [isSelected]);

  return (
    <li ref={ref} className={`card${isSelected ? " selected" : ""}`} onClick={onSelect}>
      {children}
    </li>
  );
}
