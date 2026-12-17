import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

export default function SlideInModal() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Vertical Trigger Buttons (fixed to right side) */}
      <div className="fixed -right-12 top-1/2 z-50 flex -translate-y-1/2 rotate-90 transform flex-row gap-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-l bg-amber-600 px-2 text-sm text-white shadow-lg transition-all hover:bg-amber-700"
        >
          Menu 1
        </button>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="rounded-l bg-amber-600 px-2 py-1 text-sm text-white shadow-lg transition-all hover:bg-amber-700"
        >
          Menu 2
        </button>
      </div>

      {/* Overlay & Modal */}
      <div
        className={clsx(
          "bg-black/50 fixed inset-0 z-40 flex items-center justify-end bg-opacity-30 transition-opacity",
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
        onClick={() => setIsOpen(false)}
      >
        {/* Slide-in Panel from Right */}
        <div
          className={clsx(
            "relative max-h-screen transform bg-white shadow-xl transition-transform duration-300 dark:bg-gray-800",
            "overflow-y-auto", // Enable scrolling if content is long
            "w-full max-w-md", // Responsive width
            isOpen ? "translate-x-0" : "translate-x-full",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute right-4 top-4 z-50 text-gray-600 hover:text-red-500 dark:text-gray-300"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>

          {/* Panel Content */}
          <div className="p-6">
            <h2 className="mb-4 text-xl font-semibold text-gray-800 dark:text-white">
              Side Panel
            </h2>

            <div className="space-y-4">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="border-b border-gray-200 p-3 dark:border-gray-700"
                >
                  <h3 className="font-medium text-gray-800 dark:text-gray-200">
                    Item {i + 1}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    Content for item {i + 1}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
