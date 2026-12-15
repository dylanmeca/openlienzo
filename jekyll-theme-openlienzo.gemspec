# frozen_string_literal: true

Gem::Specification.new do |spec|
  spec.name = "jekyll-theme-openlienzo"
  spec.version = "1.0.0"
  spec.authors = ["OpenLienzo"]
  spec.summary = "Tema de edición 3D para ropa clásica con Jekyll"
  spec.description = "Portada y editor 3D de ropa clásica con tejidos y capas."
  spec.homepage = "https://github.com/dylanmeca/openlienzo"
  spec.license = "LGPL-3.0-only"
  spec.required_ruby_version = ">= 3.0"

  spec.files = Dir.chdir(__dir__) do
    Dir[
      "{assets,_layouts,_includes,_data}/**/*",
      "LICENSE",
      "COPYING"
    ].select { |f| File.file?(f) }
  end

  spec.add_runtime_dependency "jekyll", ">= 4.3.4", "< 5"
  spec.add_runtime_dependency "jekyll-seo-tag", "~> 2.8"
  spec.add_runtime_dependency "jekyll-include-cache", "~> 0.2"
  spec.add_runtime_dependency "jekyll-sitemap", "~> 1.4"
end
