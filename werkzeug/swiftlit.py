"""Minimal parser for Swift literal data (strings, arrays, dicts, calls, enums)."""
import re, json, sys

class P:
    def __init__(s, src, i=0): s.s=src; s.i=i
    def ws(s):
        while True:
            m = re.compile(r'(\s+|//[^\n]*|/\*.*?\*/)', re.S).match(s.s, s.i)
            if not m or m.end()==s.i: return
            s.i = m.end()
    def peek(s): s.ws(); return s.s[s.i] if s.i < len(s.s) else ''
    def eat(s, c):
        s.ws(); assert s.s.startswith(c, s.i), (c, s.s[s.i:s.i+80]); s.i += len(c)
    def string(s):
        s.ws()
        if s.s.startswith('"""', s.i):
            j = s.s.index('"""', s.i+3); v = s.s[s.i+3:j]; s.i = j+3
            return v.strip('\n')
        assert s.s[s.i]=='"'; s.i+=1; out=[]
        while s.s[s.i] != '"':
            c = s.s[s.i]
            if c == '\\':
                n = s.s[s.i+1]; out.append({'n':'\n','t':'\t','"':'"','\\':'\\',"'":"'"}.get(n, n)); s.i+=2
            else: out.append(c); s.i+=1
        s.i+=1; return ''.join(out)
    def value(s):
        c = s.peek()
        if c == '"': 
            v = s.string()
            while s.peek()=='+':  # concatenation
                s.eat('+'); v += s.string()
            return v
        if c == '[':
            s.eat('[')
            if s.peek()==']': s.eat(']'); return []
            if s.peek()==':': s.eat(':'); s.eat(']'); return {}
            first = s.value()
            if s.peek()==':':
                s.eat(':'); d={str(first): s.value()}
                while s.peek()==',':
                    s.eat(',')
                    if s.peek()==']': break
                    k=s.value(); s.eat(':'); d[str(k)]=s.value()
                s.eat(']'); return d
            arr=[first]
            while s.peek()==',':
                s.eat(',')
                if s.peek()==']': break
                arr.append(s.value())
            s.eat(']'); return arr
        if c == '.':
            s.eat('.'); m=re.compile(r'\w+').match(s.s,s.i); s.i=m.end(); name=m.group()
            if s.peek()=='(': return s.call(name)
            return name
        m = re.compile(r'-?\d+(\.\d+)?').match(s.s, s.i)
        if m: s.i=m.end(); return float(m.group()) if '.' in m.group() else int(m.group())
        m = re.compile(r'[A-Za-z_][\w.]*').match(s.s, s.i)
        s.i = m.end(); w=m.group()
        if w=='true': return True
        if w=='false': return False
        if w=='nil': return None
        if s.peek()=='(': return s.call(w)
        return {'$ref': w}
    def call(s, name):
        s.eat('('); d={'$call': name}; n=0
        while s.peek()!=')':
            m = re.compile(r'(\w+)\s*:').match(s.s, s.i)
            if m and not s.s.startswith('::', s.i): s.i=m.end(); key=m.group(1)
            else: key=str(n); n+=1
            d[key]=s.value()
            if s.peek()==',': s.eat(',')
        s.eat(')'); return d

def get(src, name):
    m = re.search(r'static let ' + re.escape(name) + r'\s*(:[^=]+)?=\s*', src)
    assert m, name
    return P(src, m.end()).value()

def switch_cases(src, var):
    """var foo: [String] { switch self { case .a: return [...] ...}}"""
    m = re.search(r'var ' + var + r':\s*\[String\]\s*\{', src); i = m.end()
    end = src.find('\n    }\n', i)
    out = {}
    for cm in re.finditer(r'case \.(\w+):\s*return\s*', src[i:end]):
        out[cm.group(1)] = P(src, i+cm.end()).value()
    return out
