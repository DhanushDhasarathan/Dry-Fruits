import { useState } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import Nuts from "/images/Category/nut.png";
import Nutshover from "/images/Category/Nuts.png";
import Dryfruits from "/images/Category/c3.png";
import Dryfruitshover from "/images/Category/c4.png";
import dates from "/images/Category/dates.png";
import dateshover from "/images/Category/dates_1.png";
import raisins from "/images/Category/black_raisan.png";
import raisinshover from "/images/Category/y.png";
import Driedfruits from "/images/Category/fig.png";
import Driedfruitshover from "/images/Category/fig_1.png";
import Seeds from "/images/Category/Pumpkin seeds.png";
import Seedshover from "/images/Category/Seed.png";
import bg from "/images/offer-side-bg1.png";
import { FaChevronRight, FaChevronLeft } from "react-icons/fa";
import { Link } from "react-router-dom";

const PrevArrow = (props) => {
  const { onClick, style } = props;
  return (
    <div
      className="flex items-center justify-center rounded-full w-10 h-10 absolute left-0 z-10 -translate-y-1/2 top-1/2 cursor-pointer "
      onClick={onClick}
      style={{ ...style }}
    >
      <FaChevronLeft className="text-black text-xl" />
    </div>
  );
};

const NextArrow = (props) => {
  const { onClick, style } = props;
  return (
    <div
      className="flex items-center justify-center rounded-full w-10 h-10 absolute -right-5 z-10 -translate-y-1/2 top-1/2 cursor-pointer "
      onClick={onClick}
      style={{ ...style }}
    >
      <FaChevronRight className="text-black text-xl" />
    </div>
  );
};

const categories = [
  { name: "Nuts", defaultImage: Nuts, hoverImage: Nutshover },
  { name: "Dryfruits", defaultImage: Dryfruits, hoverImage: Dryfruitshover },
  { name: "Dates", defaultImage: dates, hoverImage: dateshover },
  { name: "Raisins", defaultImage: raisins, hoverImage: raisinshover },
  {
    name: "Driedfruits",
    defaultImage: Driedfruits,
    hoverImage: Driedfruitshover,
  },
  { name: "Seeds", defaultImage: Seeds, hoverImage: Seedshover },
];

const Category = () => {
  const [hoverIndex, setHoverIndex] = useState(null);

  const settings = {
    dots: false,
    infinite: true,
    speed: 600,
    slidesToShow: 6,
    slidesToScroll: 1,
    autoplay: true,
    arrows: true,
    prevArrow: <PrevArrow />,
    nextArrow: <NextArrow />,
    responsive: [
      { breakpoint: 1280, settings: { slidesToShow: 4 } },
      { breakpoint: 1024, settings: { slidesToShow: 3 } },
      { breakpoint: 768, settings: { slidesToShow: 2 } },
      { breakpoint: 480, settings: { slidesToShow: 1 } },
    ],
  };

  return (
    <section className="relative bg-white py-12 overflow-hidden">
      {/* Background image (left corner) */}
      <img
        src={bg}
        alt="bg"
        className="absolute -left-72 top-0 w-[35%] z-0 hidden md:block"
      />

      {/* Heading */}
      <h2 className="text-2xl font-bold text-center mb-10 relative z-10">
        Our <span className="text-green-600">Category</span>
        <div className="h-[2px] border-b-2 border-dashed border-green1 mt-3 mx-auto w-[120px] sm:w-[150px] md:w-[180px] lg:w-[220px]" />
      </h2>

      {/* Slider */}
      <div className="max-w-7xl mx-auto px-4 relative z-10">
        <Slider {...settings}>
          {categories.map((item, index) => (
            <div key={index} className="px-4">
              <Link
                to={`/category/${item.name.toLowerCase().replace(/\s+/g, "")}`}
                className="flex flex-col items-center justify-center text-center group"
                onMouseEnter={() => setHoverIndex(index)}
                onMouseLeave={() => setHoverIndex(null)}
              >
                {/* Image */}
                <div className="relative z-10">
                  <img
                    src={
                      hoverIndex === index
                        ? item.hoverImage || item.defaultImage
                        : item.defaultImage
                    }
                    alt={item.name}
                    className="w-[120px] h-[120px] object-contain mb-2 transition duration-500"
                  />
                </div>

                {/* Background bubble */}
                <div className="relative w-[130px] h-[60px] bg-white shadow border border-green-500 border-t-0 rounded-b-[60px] -mt-17 group-hover:shadow-md group-hover:shadow-green-300">
                  <span className="absolute left-[-4px] top-0 w-2 h-2 bg-green-500 rounded-full -translate-y-1/2"></span>
                  <span className="absolute right-[-4px] top-0 w-2 h-2 bg-green-500 rounded-full -translate-y-1/2"></span>
                </div>

                {/* Label */}
                <p className="font-semibold text-black text-lg mt-5">
                  {item.name}
                </p>
              </Link>
            </div>
          ))}
        </Slider>
      </div>
    </section>
  );
};

export default Category;
