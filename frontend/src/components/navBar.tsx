import { BiBarcodeReader, BiHomeAlt, BiFridge, BiBasket, BiBookOpen } from "react-icons/bi";

export type Page = "Home" | "Pantree" | "Scan" | "Recipes" | "Shopping";

const NavBar = ({
  fixed = false,
  selectedPage,
  onNavigate,
}: {
  fixed?: boolean;
  selectedPage: Page;
  onNavigate: (page: Page) => void;
}) => {
  const items: { icon: React.ReactNode; label: Page }[] = [
    { icon: <BiHomeAlt />, label: "Home" },
    { icon: <BiFridge />, label: "Pantree" },
    { icon: <BiBarcodeReader />, label: "Scan" },
    { icon: <BiBookOpen />, label: "Recipes" },
    { icon: <BiBasket />, label: "Shopping" },
  ];

  return (
    <div
      className={`px-4 bg-white/60 backdrop-blur-sm rounded-t-xl ${fixed ? "absolute bottom-0 left-0 right-0 " : ""}`}
    >
      <div className="flex justify-around text-2xl">
        {items.map((item, index) => (
          <div
            key={index}
            className={`
             w-full`}
          >
            <NavItem
              isSelected={selectedPage === item.label}
              icon={item.icon}
              label={item.label}
              onClick={() => onNavigate(item.label)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const NavItem = ({
  icon,
  isSelected,
  // label,
  onClick,
}: {
  isSelected: boolean;
  icon: React.ReactNode;
  label?: string;
  onClick: () => void;
}) => {
  return (
    <button
      className="cursor-pointer w-full h-full pt-4 pb-6 flex items-center justify-center"
      onClick={onClick}
    >
      <div
        className={`${
          isSelected ? "border-purple-500 border-b-4 flex items-center justify-center" : ""
        }`}
      >
        {icon}
        {/* <span>{label}</span> */}
      </div>
    </button>
  );
};

export { NavBar };
