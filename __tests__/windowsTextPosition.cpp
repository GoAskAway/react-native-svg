// Run with a C++17 compiler, e.g. clang++ -std=c++17 __tests__/windowsTextPosition.cpp -o /tmp/text-position
#include "../windows/RNSVG/Fabric/TextPosition.h"
#include <cassert>

using winrt::RNSVG::implementation::TextPosition;

static void multilineLabel() {
  TextPosition text;
  text.Apply({120}, {17}, {}, {});

  // XML creates a positioned wrapper for each line and a plain leaf for its content.
  for (int line = 0; line < 3; ++line) {
    auto wrapper = text;
    wrapper.Apply({120}, {}, {}, line == 0 ? std::vector<float>{} : std::vector<float>{24});
    auto leaf = wrapper;
    leaf.Apply({}, {}, {}, {});
    leaf.PlaceText();
    assert(leaf.x == 120 && leaf.y == 17 + 24 * line);
    wrapper.AdvanceFrom(leaf);
    text.AdvanceFrom(wrapper);
  }

  // Explicit coordinates reset only the specified axis.
  text.Apply({}, {30}, {2}, {3});
  text.PlaceText();
  assert(text.x == 122 && text.y == 33);
  text.Apply({0}, {}, {-1}, {});
  text.PlaceText();
  assert(text.x == -1 && text.y == 33);

  // A new Text starts at the SVG origin, independent of the previous label.
  text = {};
  text.Apply({}, {}, {6}, {4});
  text.PlaceText();
  assert(text.x == 6 && text.y == 4);
}

static void emptySubtree() {
  TextPosition text;
  text.Apply({120}, {17}, {}, {});
  text.PlaceText();
  auto empty = text;
  empty.Apply({7}, {}, {}, {90});
  auto nested = empty;
  nested.Apply({}, {}, {5}, {});
  empty.AdvanceFrom(nested);
  text.AdvanceFrom(empty);
  text.Apply({}, {}, {}, {});
  text.PlaceText();
  assert(text.x == 120 && text.y == 17);
}

static void nestedFirstCharacter() {
  TextPosition text;
  text.Apply({120}, {17}, {6}, {24});
  auto inner = text;
  inner.Apply({}, {}, {0}, {3});
  inner.PlaceText();
  assert(inner.x == 120 && inner.y == 20);

  // Absolute and relative attributes override independently for the same character.
  text.Apply({10}, {11}, {}, {});
  text.PlaceText();
  assert(text.x == 16 && text.y == 35);
  text.Apply({}, {}, {}, {-2});
  text.PlaceText();
  assert(text.x == 16 && text.y == 33);
}

int main() {
  multilineLabel();
  emptySubtree();
  nestedFirstCharacter();
}
