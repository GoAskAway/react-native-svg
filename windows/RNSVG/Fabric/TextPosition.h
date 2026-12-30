#pragma once

#include <vector>

namespace winrt::RNSVG::implementation {

// Explicit SVG coordinates in text space, before the accumulated transform.
// Each span can reset either axis independently, then offset the current position.
struct TextPosition {
  float x{0};
  float y{0};

  void Apply(
      const std::vector<float> &xs,
      const std::vector<float> &ys,
      const std::vector<float> &dx,
      const std::vector<float> &dy) noexcept {
    if (!xs.empty()) x = xs.front();
    if (!ys.empty()) y = ys.front();
    if (!dx.empty()) x += dx.front();
    if (!dy.empty()) y += dy.front();
  }
};

} // namespace winrt::RNSVG::implementation
