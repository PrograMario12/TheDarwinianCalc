export class Calculator {
  constructor(onMutationFailed) {
    this.state = {
      currentInput: "0",
      previousInput: "",
      operator: null,
      shouldResetDisplay: false,
      expression: "",
    };
    this.onMutationFailed = onMutationFailed;
  }

  handleInput(value) {
    if (/^[0-9.]$/.test(value)) {
      this._handleNumber(value);
    } else if (["+", "-", "*", "/"].includes(value)) {
      this._handleOperator(value);
    } else if (value === "=") {
      this._handleEquals();
    } else if (value === "C") {
      this.clear();
    } else if (value === "±") {
      this._handleSignToggle();
    } else if (value === "%") {
      this._handlePercent();
    }

    return this.state;
  }

  _handleNumber(num) {
    if (this.state.shouldResetDisplay) {
      this.state.currentInput = "";
      this.state.shouldResetDisplay = false;
    }

    if (num === "." && this.state.currentInput.includes(".")) return;

    if (this.state.currentInput === "0" && num !== ".") {
      this.state.currentInput = num;
    } else {
      this.state.currentInput += num;
    }
  }

  _handleOperator(op) {
    if (this.state.operator && !this.state.shouldResetDisplay) {
      this._handleEquals();
    }
    this.state.previousInput = this.state.currentInput;
    this.state.operator = op;
    this.state.shouldResetDisplay = true;

    const opSymbol = { "+": "+", "-": "−", "*": "×", "/": "÷" }[op];
    this.state.expression = `${this.state.previousInput} ${opSymbol}`;
  }

  _handleEquals() {
    if (!this.state.operator || !this.state.previousInput) return;

    const prev = parseFloat(this.state.previousInput);
    const curr = parseFloat(this.state.currentInput);
    let result;

    try {
      switch (this.state.operator) {
        case "+":
          result = prev + curr;
          break;
        case "-":
          result = prev - curr;
          break;
        case "*":
          result = prev * curr;
          break;
        case "/":
          if (curr === 0) {
            this.handleError("ERROR ÷0", "Mutación fallida");
            return;
          }
          result = prev / curr;
          break;
        default:
          return;
      }

      result = parseFloat(result.toPrecision(12)); // Avoid floating math weirdness

      const opSymbol = { "+": "+", "-": "−", "*": "×", "/": "÷" }[
        this.state.operator
      ];
      this.state.expression = `${this.state.previousInput} ${opSymbol} ${this.state.currentInput} =`;
      this.state.currentInput = String(result);
      this.state.operator = null;
      this.state.previousInput = "";
      this.state.shouldResetDisplay = true;
    } catch (e) {
      this.handleError();
    }
  }

  clear() {
    this.state = {
      currentInput: "0",
      previousInput: "",
      operator: null,
      shouldResetDisplay: false,
      expression: "",
    };
  }

  _handleSignToggle() {
    if (this.state.currentInput === "0") return;
    this.state.currentInput = this.state.currentInput.startsWith("-")
      ? this.state.currentInput.slice(1)
      : "-" + this.state.currentInput;
  }

  _handlePercent() {
    const val = parseFloat(this.state.currentInput);
    if (!isNaN(val)) {
      this.state.currentInput = String(val / 100);
    }
  }

  handleError(displayText = "ERROR", expressionText = "Mutación fallida") {
    this.state.currentInput = displayText;
    this.state.expression = expressionText;
    if (this.onMutationFailed) {
      this.onMutationFailed();
    }
  }
}
