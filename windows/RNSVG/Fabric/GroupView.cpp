#include "pch.h"

#include "GroupView.h"

#include "RenderableView.h"

namespace winrt::RNSVG::implementation {

REACT_STRUCT(SvgGroupProps)
struct SvgGroupProps : winrt::implements<SvgGroupProps, winrt::Microsoft::ReactNative::IComponentProps> {
  SvgGroupProps(const winrt::Microsoft::ReactNative::ViewProps &props, const winrt::Microsoft::ReactNative::IComponentProps& cloneFrom) REACT_SVG_RENDERABLE_COMMON_PROPS_INIT 
  {
    REACT_BEGIN_SVG_RENDERABLE_COMMON_PROPS_CLONE(SvgGroupProps)
    REACT_END_SVG_RENDERABLE_COMMON_PROPS_CLONE
  }

  void SetProp(uint32_t hash, winrt::hstring propName, winrt::Microsoft::ReactNative::IJSValueReader value) noexcept {
    winrt::Microsoft::ReactNative::ReadProp(hash, propName, value, *this);
  }

  REACT_SVG_RENDERABLE_COMMON_PROPS;
};

struct GroupView : winrt::implements<GroupView, winrt::Windows::Foundation::IInspectable, RenderableView> {
 public:
  GroupView() = default;

  const wchar_t *GetSvgElementName() noexcept override {
    return L"g";
  }

  void OnRender(const SvgView &svgView, ID2D1SvgDocument &document, ID2D1SvgElement &element) noexcept override {
    auto props = winrt::get_self<SvgGroupProps>(m_props);
    SetCommonSvgProps(svgView, document, element, *props);
  }

  // Offset filters emit a single, untransformed rectangle in the preceding defs.
  winrt::com_ptr<ID2D1RectangleGeometry> OverlayClip(ID2D1SvgDocument &document) const noexcept override {
    const auto &id = winrt::get_self<SvgGroupProps>(m_props)->clipPath;
    if (!id || id->empty()) return {};
    winrt::com_ptr<ID2D1SvgElement> clip, rect, last;
    if (FAILED(document.FindElementById(id->c_str(), clip.put()))) return {};
    if (!clip || clip->IsAttributeSpecified(L"transform")) return {};
    clip->GetFirstChild(rect.put());
    clip->GetLastChild(last.put());
    if (!rect || rect.get() != last.get() || rect->GetTagNameLength() != 4) return {};
    wchar_t tag[5]{};
    if (FAILED(rect->GetTagName(tag, 5))) return {};
    if (std::wstring(tag) != L"rect" || rect->IsAttributeSpecified(L"transform") ||
        rect->IsAttributeSpecified(L"rx") || rect->IsAttributeSpecified(L"ry")) return {};

    D2D1_SVG_LENGTH x{}, y{}, width{}, height{};
    auto read = [&](const wchar_t *name, D2D1_SVG_LENGTH &value) {
      return SUCCEEDED(rect->GetAttributeValue(name, &value)) && value.units == D2D1_SVG_LENGTH_UNITS_NUMBER;
    };
    if (!read(L"x", x) || !read(L"y", y) || !read(L"width", width) || !read(L"height", height)) return {};
    const auto bounds = D2D1::RectF(x.value, y.value, x.value + width.value, y.value + height.value);
    winrt::com_ptr<ID2D1Factory> factory;
    document.GetFactory(factory.put());
    winrt::com_ptr<ID2D1RectangleGeometry> geometry;
    if (FAILED(factory->CreateRectangleGeometry(&bounds, geometry.put()))) return {};
    return geometry;
  }

  // g 的 transform matrix（common props.matrix）。RecurseRenderNode 累积父链 matrix
  // 传给子 text 元素，用于算 text 在 SVG 坐标系的位置。
  std::optional<std::vector<float>> GetMatrix() const noexcept override {
    auto props = winrt::get_self<SvgGroupProps>(m_props);
    return props->matrix;
  }
};

void RegisterGroupComponent(const winrt::Microsoft::ReactNative::IReactPackageBuilderFabric &builder) noexcept {
  RegisterRenderableComponent<SvgGroupProps, GroupView>(L"RNSVGGroup", builder);
}

} // namespace winrt::RNSVG::implementation
