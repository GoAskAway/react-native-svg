// Run with a C++17 compiler, e.g. clang++ -std=c++17 __tests__/windowsTextPosition.cpp -o /tmp/text-position
#include "../windows/RNSVG/Fabric/TextPosition.h"
#include <cassert>

using winrt::RNSVG::implementation::TextPosition;

int main() {
  TextPosition position;
  position.Apply({120}, {17}, {}, {});

  // XML creates a positioned wrapper for each line and a plain leaf for its content.
  for (int line = 0; line < 3; ++line) {
    position.Apply({120}, {}, {}, line == 0 ? std::vector<float>{} : std::vector<float>{24});
    position.Apply({}, {}, {}, {});
    assert(position.x == 120 && position.y == 17 + 24 * line);
  }

  // Nested offsets apply once. Explicit coordinates reset only the specified axis.
  position.Apply({}, {}, {5}, {-2});
  position.Apply({}, {30}, {2}, {3});
  assert(position.x == 127 && position.y == 33);
  position.Apply({0}, {}, {-1}, {});
  assert(position.x == -1 && position.y == 33);

  // A separate text element starts at the SVG origin.
  position = {};
  position.Apply({}, {}, {6}, {4});
  assert(position.x == 6 && position.y == 4);
}
