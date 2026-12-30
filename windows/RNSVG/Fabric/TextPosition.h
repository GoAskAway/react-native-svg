#pragma once

#include <vector>

namespace winrt::RNSVG::implementation {

// Explicit SVG coordinates in text space, before the accumulated transform.
// Nested spans can override each attribute until the first character is placed.
struct TextPosition {
  float x{0};
  float y{0};

  void Apply(
      const std::vector<float> &xs,
      const std::vector<float> &ys,
      const std::vector<float> &dx,
      const std::vector<float> &dy) noexcept {
    hasText = false;
    if (!xs.empty()) x = xs.front();
    if (!ys.empty()) y = ys.front();
    if (!dx.empty()) pendingDX = dx.front();
    if (!dy.empty()) pendingDY = dy.front();
  }

  void PlaceText() noexcept {
    x += pendingDX;
    y += pendingDY;
    pendingDX = pendingDY = 0;
    hasText = true;
  }

  // An empty subtree has no character to position and cannot move its siblings.
  void AdvanceFrom(const TextPosition &child) noexcept {
    if (child.hasText) *this = child;
  }

 private:
  float pendingDX{0};
  float pendingDY{0};
  bool hasText{false};
};

} // namespace winrt::RNSVG::implementation
