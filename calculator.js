const Syntax_Error = new Error("Syntax Error");
const Overflow_Error = new Error("Overflow Error");


class Calculator {

    constructor() {

        this.display = document.getElementById("display");
        this.history = [];
        this.X = 0;
        this.Y = 0;
        this.Z = 0;
        this.openCount = 0;
        this.closeCount = 0
        this.isSolving = false;
        this.isError = false;
    }

    clear() {
        this.display.textContent = "";
        this.isError = false;
    }

    clearMemory() {
        this.history = [];
        this.X = 0;
        this.Y = 0;
        this.Z = 0;
    }

    backspace() {

        if (this.display.textContent.length == 0 || this.isError) return;

        this.display.textContent = this.display.textContent.slice(0, this.display.textContent.length - 1);
    }

    recallEq() {

        if (this.history.length == 0) return;

        this.display.textContent = this.history.pop();
        this.isError = false;
    }

    switchKeys() {
        // TODO: add more keys
    }

    solveEq() {

        if (this.isSolving || this.isError) return;

        this.isSolving = true;
        try {
            const eqStr = this.display.textContent.replaceAll(' ', '').replaceAll('\n', '');
            const ansStr = this.verifyAns(solve(tokenize(this, eqStr)));
            console.log(ansStr);

            if (ansStr) {
                this.display.textContent = ansStr;
                this.history.push(eqStr);
            }
        }
        catch (err) {
            this.display.textContent = err.message;
            this.isError = true;            
        }
        this.isSolving = false;
    }

    verifyAns(answer) {

        // CHECK FOR BAD TOKENS
        if (answer.length > 2) throw Syntax_Error;
        if (answer[0] == Infinity) throw Overflow_Error;
        if (typeof answer[0] != "number") return null;

        // ASSIGN VALUE TO VARIABLE IF FOUND
        switch(answer[1]) {
            case "X":
                this.X = answer[0];
                break;
            case "Y":
                this.Y = answer[0];
                break;
            case "Z":
                this.Z = answer[0];
                break;
            case undefined:
                break;
            default:
                throw Syntax_Error;
        }
        // RETURN ANSWER AS STRING
        return "" + answer[0];
    }

    assignVar(varChar, val) {

        if (varChar.length != 1 || !("XYZ".includes(varChar)) || typeof val != "number") throw TypeError;

        this[varChar] = val;

    }

    appendToDisplay(ev) {

        if (ev.target == ev.currentTarget || this.isSolving || this.isError) return;

        this.display.textContent += ev.target.textContent;
    }
}

const pipe = (...fns) => x => fns.reduce((v, f) => f(v), x);

// NOTE: 
// Factorial and subfactorial functions are limited to non-negative whole numbers (for now).
// No error will be thrown if calculated for a decimal number, but an incorrect result will be returned.
const factorial = x => {
    
    let product = 1;
    
    while (x > 0) {
        product *= x;
        x--;
    }
    return product;
}

const subfactorial = x => Math.round(factorial(x) / Math.E);


function tokenize(calc, eqStr) {
    let tokens = [];
    let temp = eqStr;
    let match;

    while (temp.length > 0) {

        // MATCH NUMBERS
        match = temp.match(/^[0-9]+\.?[0-9]*|^\.[0-9]+/);

        if (match) {
            let matchVal = match[0];

            tokens.push(+matchVal);
            temp = temp.slice(matchVal.length);
            continue;
        }
        // MATCH BRACKETS
        match = temp.match(/^\(.*\)/);

        if (match) {
            let matchVal = match[0].replace('(', '').replace(')', '');

            tokens.push(tokenize(calc, matchVal));
            temp = temp.slice(match[0].length);
            continue;
        }
        // MATCH YIELD STATEMENT
        match = temp.match(/^⇒[XYZ]$/);

        if (match) {

            tokens.push(temp[temp.length - 1]);
            temp = temp.slice(2);
            continue;
        }
        // MATCH SYMBOLS
        if ("+‒*/%^√()!-".includes(temp[0])) {

            tokens.push(temp[0]);
            temp = temp.slice(1);
            continue;
        }
        // MATCH VARIABLES
        if ("XYZ".includes(temp[0])) {

            tokens.push(calc[temp[0]]);
            temp = temp.slice(1);
            continue;
        }
        throw Syntax_Error;
    }
    console.log(tokens);

    return tokens;
}

const solve = pipe(
    parenthesisOp, 
    factorialOp,
    negateOp,
    exponentOp,
    multiplyOp,
    additionOp
);

function parenthesisOp(tokens) {

    for (let i = 0; i < tokens.length; i++) {

        if (tokens[i] instanceof Array) {

            tokens[i] = +solve(tokens[i]);
        }
    }
    return tokens;
}

function factorialOp(tokens) {

    // FACTORIAL
    for (let i = 1; i < tokens.length;) {

        if (tokens[i] != '!' || typeof tokens[i - 1] != "number") {
            i++;
            continue;
        }

        tokens.splice(i - 1, 2, factorial(tokens[i - 1]));
    }
    // SUBFACTORIAL
    for (let i = tokens.length - 1; i >= 0; i--) {

        if (tokens[i] != '!' || typeof tokens[i + 1] != "number") continue;
        
        tokens.splice(i, 2, subfactorial(tokens[i + 1]));
    }
    return tokens;
}

function negateOp(tokens) {

    for (let i = 0; i < tokens.length - 1; i++) {

        if (tokens[i] != '-') continue;
        if (typeof tokens[i + 1] != "number") throw Syntax_Error;
        
        tokens.splice(i, 2, -tokens[i + 1]);
    }
    return tokens
}

function exponentOp(tokens) {

    let product;

    for (let i = 0; i < tokens.length - 1;) {

        switch (tokens[i]) {

            case '^':
                if (i == 0) continue;

                product = tokens[i - 1] ** tokens[i + 1];

                if (isNaN(product)) throw Syntax_Error;

                tokens.splice(i - 1, 3, product);
                break;
            case '√':
                product = Math.sqrt(tokens[i + 1]);

                if (isNaN(product)) throw Syntax_Error;

                tokens.splice(i, 2, product);
                break;
            default:
                i++;
                continue;
        }
    }
    return tokens;
}

function multiplyOp(tokens) {

    // IMPLICIT MULTIPLICATION
    for (let i = 0; i < tokens.length - 1;) {

        if (typeof tokens[i] != "number" || typeof tokens[i + 1] != "number"){
            i++;
            continue;
        }

        tokens.splice(i, 2, tokens[i] * tokens[i + 1]);
    }

    let product;

    for (let i = 1; i < tokens.length - 1;) {

        switch (tokens[i]) {

            case '*':
                product = tokens[i - 1] * tokens[i + 1];
                break;
            case '/':
                product = tokens[i - 1] / tokens[i + 1];
                break;
            case '%':
                product = tokens[i - 1] % tokens[i + 1];
                break;
            default:
                i++;
                continue;
        }
        if (isNaN(product)) throw Syntax_Error;

        tokens.splice(i - 1, 3, product);
    }
    return tokens;
}

function additionOp(tokens) {
    
    let sum;

    for (let i = 1; i < tokens.length - 1;) {

            switch (tokens[i]) {

                case '+':
                    sum = tokens[i - 1] + tokens[i + 1];
                    break;
                case '‒':
                    sum = tokens[i - 1] - tokens[i + 1];
                    break;
                default:
                    i++;
                    continue;
        }
        if (typeof sum != "number") throw Syntax_Error;

        tokens.splice(i - 1, 3, sum);
    }
    return tokens;
}

function main() {

    // DEFINE CONSTANTS
    const calc = new Calculator();
    const operatorsDiv = document.querySelector(".operators");
    const numbersDiv = document.querySelector(".numbers");
    const clearBtn = document.getElementById("clear");
    const memClearBtn = document.getElementById("mem-clear");
    const solveBtn = document.getElementById("solve");
    const backspaceBtn = document.getElementById("backspace");
    const recallBtn = document.getElementById("recall");

    // ADD EVENT LISTENERS
    operatorsDiv.addEventListener("click", (ev) => calc.appendToDisplay(ev));
    numbersDiv.addEventListener("click", (ev) => calc.appendToDisplay(ev));
    clearBtn.addEventListener("click", () => calc.clear());
    memClearBtn.addEventListener("click", () => calc.clearMemory());
    solveBtn.addEventListener("click", () => calc.solveEq());
    backspaceBtn.addEventListener("click", () => calc.backspace());
    recallBtn.addEventListener("click", () => calc.recallEq());
}


main();
