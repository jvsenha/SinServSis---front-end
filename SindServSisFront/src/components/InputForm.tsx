type InputFormProps = {
  placeholder: string;
  value: string;
  type: string;
  onChange: (value: string) => void;
  width?: string;
  required?: boolean;
};

export default function InputForm({
  placeholder,
  value,
  type,
  onChange,
  width,
  required = true,
}: InputFormProps) {
  return (
    <div
      className="flex h-12 min-w-0 w-full items-center overflow-hidden rounded-lg border-[1.5px] border-black bg-white shadow-[2.5px_3px_0_#000] transition-shadow duration-250 ease-in-out focus-within:shadow-[5.5px_7px_0_#000]"
      style={{ width }}
    >
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="h-full min-w-0 w-full bg-transparent px-4 text-base text-black outline-none placeholder-gray-500"
      />
    </div>
  );
}
