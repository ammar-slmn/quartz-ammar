import type { Root } from "mdast"
import type { Element, Root as HtmlRoot } from "hast"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../types"
import rehypePrettyCode, { Options as CodeOptions, Theme as CodeTheme } from "rehype-pretty-code"

interface Theme extends Record<string, CodeTheme> {
  light: CodeTheme
  dark: CodeTheme
}

interface Options {
  theme?: Theme
  keepBackground?: boolean
}

const defaultOptions: Options = {
  theme: {
    light: "github-light",
    dark: "github-dark",
  },
  keepBackground: false,
}

export const SyntaxHighlighting: QuartzTransformerPlugin<Partial<Options>> = (userOpts) => {
  const opts: CodeOptions = { ...defaultOptions, ...userOpts }

  return {
    name: "SyntaxHighlighting",
    markdownPlugins() {
      return [() => (tree: Root) => {
        visit(tree, "code", (block) => {
          if (block.lang) block.lang = block.lang.toLowerCase()
        })
      }]
    },
    htmlPlugins() {
      return [[rehypePrettyCode, opts], codeBlockSpacing]
    },
  }
}

function codeBlockSpacing() {
  return (tree: HtmlRoot) => {
    const blocks = tree.children.filter((node): node is Element => node.type === "element")
    const isCode = (node: Element) =>
      node.tagName === "pre" || "data-rehype-pretty-code-figure" in node.properties

    // Assign each gap to the following block so adjacent code blocks share one gap.
    for (let i = 1; i < blocks.length; i++) {
      const previous = blocks[i - 1]
      const current = blocks[i]
      if (!isCode(previous) && !isCode(current)) continue
      const end = previous.position?.end.line
      const start = current.position?.start.line
      if (!end || !start) continue
      const lines = Math.max(0, start - end - 1)
      const style = current.properties.style
      current.properties.style = `${style ? `${style};` : ""}margin-top:${lines}lh`
    }
  }
}
