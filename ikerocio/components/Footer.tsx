import { Copyleft } from "lucide-react";

const Footer = () => {
  return (
    <div className="px-3 pt-2 pb-3 text-center text-xs text-gray-600 md:px-4 md:pt-3 md:pb-6">
      <span className="inline-flex items-center gap-1">
        <Copyleft className="w-4 h-4 text-gray-500" />v
        {process.env.NEXT_PUBLIC_APP_VERSION}
      </span>
    </div>
  );
};

export default Footer;
