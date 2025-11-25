import type p5 from 'p5';

/**
 * Vector drawing functions for characters
 * Ported from Space Type Generator's keyboardEngine
 * Copyright (c) Kiel Mutschelknaus - CC BY-NC-SA 4.0
 *
 * Simplified version using basic p5 shapes to avoid bezierVertex issues
 */

type GraphicsContext = p5 | p5.Graphics;

export const drawChar = (
  g: GraphicsContext,
  char: string,
  typeX: number,
  typeY: number,
  _SA: number = 0
): void => {
  switch (char) {
    case 'A':
    case 'a':
      g.line(0, typeY, typeX / 2, 0);
      g.line(typeX / 2, 0, typeX, typeY);
      g.line(typeX * 0.2, typeY * 0.6, typeX * 0.8, typeY * 0.6);
      break;
    case 'B':
    case 'b':
      g.line(0, 0, 0, typeY);
      g.line(0, 0, typeX * 0.6, 0);
      g.arc(typeX * 0.6, typeY * 0.25, typeX * 0.8, typeY * 0.5, -Math.PI / 2, Math.PI / 2);
      g.line(0, typeY / 2, typeX * 0.6, typeY / 2);
      g.arc(typeX * 0.6, typeY * 0.75, typeX * 0.8, typeY * 0.5, -Math.PI / 2, Math.PI / 2);
      g.line(0, typeY, typeX * 0.6, typeY);
      break;
    case 'C':
    case 'c':
      g.arc(typeX / 2, typeY / 2, typeX, typeY, Math.PI / 4, Math.PI * 7 / 4);
      break;
    case 'D':
    case 'd':
      g.line(0, 0, 0, typeY);
      g.line(0, 0, typeX * 0.5, 0);
      g.arc(typeX * 0.5, typeY / 2, typeX, typeY, -Math.PI / 2, Math.PI / 2);
      g.line(0, typeY, typeX * 0.5, typeY);
      break;
    case 'E':
    case 'e':
      g.line(0, 0, typeX, 0);
      g.line(0, 0, 0, typeY);
      g.line(0, typeY, typeX, typeY);
      g.line(0, typeY / 2, typeX * 0.75, typeY / 2);
      break;
    case 'F':
    case 'f':
      g.line(0, 0, typeX, 0);
      g.line(0, 0, 0, typeY);
      g.line(0, typeY / 2, typeX * 0.75, typeY / 2);
      break;
    case 'G':
    case 'g':
      g.bezier(typeX, 3*typeY/4, typeX, 7*typeY/8, 5*typeX/6, typeY, typeX/2, typeY);
      g.bezier(typeX/2, typeY, typeX/6, typeY, 0, 5*typeY/6, 0, 2*typeY/3);
      g.line(0, 2*typeY/3, 0, typeY/3);
      g.bezier(0, typeY/3, 0, typeY/6, typeX/6, 0, typeX/2, 0);
      g.bezier(typeX/2, 0, 5*typeX/6, 0, typeX, typeY/8, typeX, typeY/4);
      g.line(typeX, typeY, typeX, 15*typeY/28);
      g.line(5*typeX/8, 15*typeY/28, typeX, 15*typeY/28);
      break;
    case 'H':
    case 'h':
      g.line(0, 0, 0, typeY);
      g.line(typeX, 0, typeX, typeY);
      g.line(0, typeY / 2, typeX, typeY / 2);
      break;
    case 'I':
    case 'i':
      g.line(0, 0, typeX, 0);
      g.line(0, typeY, typeX, typeY);
      g.line(typeX / 2, 0, typeX / 2, typeY);
      break;
    case 'J':
    case 'j':
      g.line(typeX / 2, 0, typeX, 0);
      g.line(typeX, 0, typeX, typeY * 0.7);
      g.arc(typeX / 2, typeY * 0.7, typeX, typeY * 0.6, 0, Math.PI);
      break;
    case 'K':
    case 'k':
      g.line(0, 0, 0, typeY);
      g.line(0, typeY * 0.5, typeX, 0);
      g.line(0, typeY * 0.5, typeX, typeY);
      break;
    case 'L':
    case 'l':
      g.line(0, 0, 0, typeY);
      g.line(0, typeY, typeX, typeY);
      break;
    case 'M':
    case 'm':
      g.line(0, typeY, 0, 0);
      g.line(0, 0, typeX / 2, typeY * 0.6);
      g.line(typeX / 2, typeY * 0.6, typeX, 0);
      g.line(typeX, 0, typeX, typeY);
      break;
    case 'N':
    case 'n':
      g.line(0, typeY, 0, 0);
      g.line(0, 0, typeX, typeY);
      g.line(typeX, typeY, typeX, 0);
      break;
    case 'O':
    case 'o':
      g.ellipse(typeX / 2, typeY / 2, typeX, typeY);
      break;
    case 'P':
    case 'p':
      g.line(0, 0, 0, typeY);
      g.line(0, 0, typeX * 0.6, 0);
      g.arc(typeX * 0.6, typeY * 0.25, typeX * 0.8, typeY * 0.5, -Math.PI / 2, Math.PI / 2);
      g.line(0, typeY / 2, typeX * 0.6, typeY / 2);
      break;
    case 'Q':
    case 'q':
      g.ellipse(typeX / 2, typeY / 2, typeX, typeY);
      g.line(typeX * 0.6, typeY * 0.6, typeX, typeY);
      break;
    case 'R':
    case 'r':
      g.line(0, 0, 0, typeY);
      g.line(0, 0, typeX * 0.6, 0);
      g.arc(typeX * 0.6, typeY * 0.25, typeX * 0.8, typeY * 0.5, -Math.PI / 2, Math.PI / 2);
      g.line(0, typeY / 2, typeX * 0.6, typeY / 2);
      g.line(typeX * 0.4, typeY / 2, typeX, typeY);
      break;
    case 'S':
    case 's':
      g.line(27*typeX/28, typeY/4, 27*typeX/28, 13*typeY/56);
      g.bezier(27*typeX/28, 13*typeY/56, 27*typeX/28, 4*typeY/28, 7*typeX/8, 0, typeX/2, 0);
      g.bezier(typeX/2, 0, typeX/4, 0, typeX/28, 2*typeY/28, typeX/28, 11*typeY/56);
      g.line(typeX/28, 11*typeY/56, typeX/28, 6*typeY/28);
      g.bezier(typeX/28, 6*typeY/28, typeX/28, 17*typeY/56, typeX/8, 21*typeY/56, typeX/3, 12*typeY/28);
      g.line(typeX/3, 12*typeY/28, 20*typeX/28, 29*typeY/56);
      g.bezier(20*typeX/28, 29*typeY/56, 26*typeX/28, 16*typeY/28, typeX, 18*typeY/28, typeX, 41*typeY/56);
      g.line(typeX, 41*typeY/56, typeX, 3*typeY/4);
      g.bezier(typeX, 3*typeY/4, typeX, 26*typeY/28, 22*typeX/28, typeY, typeX/2, typeY);
      g.bezier(typeX/2, typeY, typeX/4, typeY, typeX/28, 53*typeY/56, typeX/28, 3*typeY/4);
      g.line(typeX/28, 3*typeY/4, typeX/28, 41*typeY/56);
      break;
    case 'T':
    case 't':
      g.line(0, 0, typeX, 0);
      g.line(typeX / 2, 0, typeX / 2, typeY);
      break;
    case 'U':
    case 'u':
      g.line(0, 0, 0, typeY * 0.6);
      g.arc(typeX / 2, typeY * 0.6, typeX, typeY * 0.8, 0, Math.PI);
      g.line(typeX, 0, typeX, typeY * 0.6);
      break;
    case 'V':
    case 'v':
      g.line(0, 0, typeX / 2, typeY);
      g.line(typeX / 2, typeY, typeX, 0);
      break;
    case 'W':
    case 'w':
      g.line(0, 0, typeX * 0.25, typeY);
      g.line(typeX * 0.25, typeY, typeX / 2, typeY * 0.4);
      g.line(typeX / 2, typeY * 0.4, typeX * 0.75, typeY);
      g.line(typeX * 0.75, typeY, typeX, 0);
      break;
    case 'X':
    case 'x':
      g.line(0, 0, typeX, typeY);
      g.line(typeX, 0, 0, typeY);
      break;
    case 'Y':
    case 'y':
      g.line(0, 0, typeX / 2, typeY / 2);
      g.line(typeX, 0, typeX / 2, typeY / 2);
      g.line(typeX / 2, typeY / 2, typeX / 2, typeY);
      break;
    case 'Z':
    case 'z':
      g.line(0, 0, typeX, 0);
      g.line(typeX, 0, 0, typeY);
      g.line(0, typeY, typeX, typeY);
      break;

    // Numbers
    case '0':
      g.ellipse(typeX / 2, typeY / 2, typeX, typeY);
      g.line(typeX * 0.7, typeY * 0.3, typeX * 0.3, typeY * 0.7);
      break;
    case '1':
      g.line(typeX * 0.3, typeY * 0.2, typeX / 2, 0);
      g.line(typeX / 2, 0, typeX / 2, typeY);
      g.line(typeX * 0.2, typeY, typeX * 0.8, typeY);
      break;
    case '2':
      g.arc(typeX / 2, typeY * 0.3, typeX, typeY * 0.6, Math.PI, 0);
      g.line(typeX, typeY * 0.3, 0, typeY);
      g.line(0, typeY, typeX, typeY);
      break;
    case '3':
      g.arc(typeX / 2, typeY * 0.28, typeX * 0.9, typeY * 0.5, Math.PI * 1.2, Math.PI * 2.3);
      g.arc(typeX / 2, typeY * 0.72, typeX * 0.9, typeY * 0.5, -Math.PI * 0.3, Math.PI * 0.8);
      break;
    case '4':
      g.line(typeX * 0.7, 0, 0, typeY * 0.6);
      g.line(0, typeY * 0.6, typeX, typeY * 0.6);
      g.line(typeX * 0.7, 0, typeX * 0.7, typeY);
      break;
    case '5':
      g.line(typeX, 0, 0, 0);
      g.line(0, 0, 0, typeY * 0.4);
      g.line(0, typeY * 0.4, typeX * 0.6, typeY * 0.4);
      g.arc(typeX / 2, typeY * 0.7, typeX, typeY * 0.6, -Math.PI * 0.3, Math.PI * 0.9);
      break;
    case '6':
      g.arc(typeX / 2, typeY * 0.7, typeX * 0.9, typeY * 0.6, 0, Math.PI * 2);
      g.line(typeX * 0.05, typeY * 0.5, typeX * 0.4, 0);
      break;
    case '7':
      g.line(0, 0, typeX, 0);
      g.line(typeX, 0, typeX * 0.3, typeY);
      break;
    case '8':
      g.ellipse(typeX / 2, typeY * 0.28, typeX * 0.8, typeY * 0.5);
      g.ellipse(typeX / 2, typeY * 0.72, typeX * 0.9, typeY * 0.55);
      break;
    case '9':
      g.ellipse(typeX / 2, typeY * 0.3, typeX * 0.9, typeY * 0.6);
      g.line(typeX * 0.95, typeY * 0.5, typeX * 0.6, typeY);
      break;

    // Punctuation and symbols
    case '/':
      g.line(0, typeY, typeX, 0);
      break;
    case '\\':
      g.line(0, 0, typeX, typeY);
      break;
    case '-':
      g.line(0, typeY / 2, typeX, typeY / 2);
      break;
    case '_':
      g.line(0, typeY, typeX, typeY);
      break;
    case '|':
      g.line(typeX / 2, 0, typeX / 2, typeY);
      break;
    case '.':
      g.line(typeX / 2, typeY * 0.9, typeX / 2, typeY);
      break;
    case ',':
      g.line(typeX / 2, typeY * 0.8, typeX * 0.3, typeY);
      break;
    case ':':
      g.line(typeX / 2, typeY * 0.3, typeX / 2, typeY * 0.4);
      g.line(typeX / 2, typeY * 0.8, typeX / 2, typeY * 0.9);
      break;
    case ';':
      g.line(typeX / 2, typeY * 0.3, typeX / 2, typeY * 0.4);
      g.line(typeX / 2, typeY * 0.8, typeX * 0.3, typeY);
      break;
    case '!':
      g.line(typeX / 2, 0, typeX / 2, typeY * 0.7);
      g.line(typeX / 2, typeY * 0.85, typeX / 2, typeY);
      break;
    case '?':
      g.arc(typeX / 2, typeY * 0.25, typeX, typeY * 0.5, Math.PI, 0);
      g.line(typeX, typeY * 0.25, typeX / 2, typeY * 0.6);
      g.line(typeX / 2, typeY * 0.85, typeX / 2, typeY);
      break;
    case '+':
      g.line(0, typeY / 2, typeX, typeY / 2);
      g.line(typeX / 2, typeY * 0.2, typeX / 2, typeY * 0.8);
      break;
    case '=':
      g.line(0, typeY * 0.4, typeX, typeY * 0.4);
      g.line(0, typeY * 0.6, typeX, typeY * 0.6);
      break;
    case '*':
      g.line(typeX / 2, typeY * 0.2, typeX / 2, typeY * 0.8);
      g.line(typeX * 0.15, typeY * 0.35, typeX * 0.85, typeY * 0.65);
      g.line(typeX * 0.15, typeY * 0.65, typeX * 0.85, typeY * 0.35);
      break;
    case '#':
      g.line(typeX * 0.3, 0, typeX * 0.2, typeY);
      g.line(typeX * 0.7, 0, typeX * 0.6, typeY);
      g.line(0, typeY * 0.35, typeX, typeY * 0.35);
      g.line(0, typeY * 0.65, typeX, typeY * 0.65);
      break;
    case '$':
      g.arc(typeX / 2, typeY * 0.3, typeX * 0.9, typeY * 0.5, Math.PI * 0.8, Math.PI * 2.2);
      g.arc(typeX / 2, typeY * 0.7, typeX * 0.9, typeY * 0.5, -Math.PI * 0.2, Math.PI * 1.2);
      g.line(typeX / 2, 0, typeX / 2, typeY);
      break;
    case '%':
      g.line(0, typeY, typeX, 0);
      g.ellipse(typeX * 0.25, typeY * 0.25, typeX * 0.4, typeY * 0.4);
      g.ellipse(typeX * 0.75, typeY * 0.75, typeX * 0.4, typeY * 0.4);
      break;
    case '&':
      g.ellipse(typeX * 0.35, typeY * 0.3, typeX * 0.5, typeY * 0.5);
      g.line(typeX * 0.1, typeY * 0.5, typeX, typeY);
      g.line(typeX * 0.1, typeY * 0.5, typeX * 0.7, typeY);
      g.arc(typeX * 0.4, typeY * 0.75, typeX * 0.6, typeY * 0.5, Math.PI * 0.5, Math.PI * 1.2);
      break;
    case '@':
      g.ellipse(typeX / 2, typeY / 2, typeX, typeY);
      g.ellipse(typeX * 0.55, typeY * 0.5, typeX * 0.4, typeY * 0.4);
      g.line(typeX * 0.75, typeY * 0.5, typeX * 0.75, typeY * 0.75);
      break;
    case '"':
      g.line(typeX * 0.3, 0, typeX * 0.3, typeY * 0.25);
      g.line(typeX * 0.7, 0, typeX * 0.7, typeY * 0.25);
      break;
    case "'":
      g.line(typeX / 2, 0, typeX / 2, typeY * 0.25);
      break;
    case '(':
      g.arc(typeX * 0.8, typeY / 2, typeX * 1.2, typeY, Math.PI / 2, Math.PI * 1.5);
      break;
    case ')':
      g.arc(typeX * 0.2, typeY / 2, typeX * 1.2, typeY, -Math.PI / 2, Math.PI / 2);
      break;
    case '[':
      g.line(typeX * 0.3, 0, typeX * 0.8, 0);
      g.line(typeX * 0.3, 0, typeX * 0.3, typeY);
      g.line(typeX * 0.3, typeY, typeX * 0.8, typeY);
      break;
    case ']':
      g.line(typeX * 0.2, 0, typeX * 0.7, 0);
      g.line(typeX * 0.7, 0, typeX * 0.7, typeY);
      g.line(typeX * 0.2, typeY, typeX * 0.7, typeY);
      break;
    case '<':
      g.line(typeX, typeY * 0.2, 0, typeY / 2);
      g.line(0, typeY / 2, typeX, typeY * 0.8);
      break;
    case '>':
      g.line(0, typeY * 0.2, typeX, typeY / 2);
      g.line(typeX, typeY / 2, 0, typeY * 0.8);
      break;
    case ' ':
      // Space - draw nothing
      break;
    default:
      // For unsupported characters, draw a simple diagonal
      g.line(0, typeY, typeX, 0);
  }
};
