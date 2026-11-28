import React from "react";

// Estendemos as propriedades nativas de botão do HTML
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

export function ButtonCustom({ children, className, ...props }: ButtonProps) {
  return (
    <button
      className={`max-w-md w-full cursor-pointer transition-all bg-[var(--bg-second-2)] text-black px-6 py-2 border-[1.5px] border-black rounded-lg shadow-[2.5px_3px_0_#000] transition-shadow duration-[250ms] ease-in-out focus-within:shadow-[5.5px_7px_0_#000]  hover:brightness-110 hover:-translate-y-[1px] hover:border-b-[6px] hover:brightness-110 hover:-translate-y-[1px] hover:border-b-[6px]
active:border-b-[2px] active:brightness-90 active:translate-y-[2px] ${className ?? ""}`}
      {...props}
    >
      {children}
    </button>
  );
}
