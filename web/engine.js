// One in-memory referee per host. The shared rules use generators for pending
// decisions. Replaying accepted inputs, timestamps and random draws reconstructs
// their continuations after the host refreshes, without sending the journal.
window.createSalemTable = function(saved) {
  'use strict';
  const modules = Object.create(null);
  const pool = new Uint32Array(1);
  let event, index;
  const Date = {now:()=>event?.at ?? globalThis.Date.now()};
  function record(make) {
    if(index === event.r.length) event.r.push(make());
    return event.r[index++];
  }
  const rng = {
    randomInt(min,max) {
      if (max===undefined) {max=min;min=0}
      const width=max-min, bound=Math.floor(4294967296/width)*width;
      return record(()=>{
        do { crypto.getRandomValues(pool) } while(pool[0]>=bound);
        return min+pool[0]%width;
      });
    },
    randomUUID() {
      return record(()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''));
    }
  };
  const cache = {'node:crypto':rng};
  function load(name) {
    if (cache[name]) return cache[name];
    const module={exports:{}};
    modules[name](load,module);
    return cache[name]=module.exports;
  }
  modules["./QRRSBlock"] = function(require,module){
var QRErrorCorrectLevel = require('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [

	// L
	// M
	// Q
	// H

	// 1
	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],
	
	// 2
	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	// 3
	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	// 4		
	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],
	
	// 5
	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],
	
	// 6
	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],
	
	// 7		
	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],
	
	// 8
	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],
	
	// 9
	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],
	
	// 10		
	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	// 11
	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	// 12
	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	// 13
	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	// 14
	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	// 15
	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	// 16
	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	// 17
	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	// 18
	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	// 19
	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	// 20
	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	// 21
	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	// 22
	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	// 23
	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	// 24
	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	// 25
	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	// 26
	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	// 27
	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	// 28
	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	// 29
	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	// 30
	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	// 31
	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	// 32
	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	// 33
	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	// 34
	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	// 35
	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	// 36
	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	// 37
	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	// 38
	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	// 39
	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	// 40
	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

};
modules["./QR8bitByte"] = function(require,module){
var QRMode = require('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {
			// not JIS ...
			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

};
modules["./QRMath"] = function(require,module){
var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

};
modules["./QRErrorCorrectLevel"] = function(require,module){
module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


};
modules["./QRBitBuffer"] = function(require,module){
function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

};
modules["./QRPolynomial"] = function(require,module){
var QRMath = require('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}
	
		// recursive call
		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

};
modules["./QRMode"] = function(require,module){
module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

};
modules["./QRMaskPattern"] = function(require,module){
module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

};
modules["./QRUtil"] = function(require,module){
var QRMode = require('./QRMode');
var QRPolynomial = require('./QRPolynomial');
var QRMath = require('./QRMath');
var QRMaskPattern = require('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {

            // 1 - 9

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {

            // 10 - 26

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {

            // 27 - 40

            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        // LEVEL1
        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }

        // LEVEL2

        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }

        // LEVEL3

        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        // LEVEL4
        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

};
modules["./vendor/QRCode"] = function(require,module){
//---------------------------------------------------------------------
// QRCode for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//   http://www.opensource.org/licenses/mit-license.php
//
// The word "QR Code" is registered trademark of 
// DENSO WAVE INCORPORATED
//   http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------
// Modified to work in node for this project (and some refactoring)
//---------------------------------------------------------------------

var QR8bitByte = require('./QR8bitByte');
var QRUtil = require('./QRUtil');
var QRPolynomial = require('./QRPolynomial');
var QRRSBlock = require('./QRRSBlock');
var QRBitBuffer = require('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {
		// Calculate automatically typeNumber if provided is < 1
		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;
	
		// vertical		
		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}
	
		// horizontal
		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}
	
		// fixed module
		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	// calc num max data.
	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	// end code
	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	// padding
	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	// padding
	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

};
modules["./public/data"] = function(require,module){
'use strict';
// [名称, 效果, 张数, 插图索引]
const CARDS=[
 ['指控','增加 1 点指控。',35,0],
 ['证据','增加 3 点指控。',5,1],
 ['目击','增加 7 点指控。',1,2],
 ['嫁祸','把一人的全部桌面牌移给另一人，包括指控、拘留和蓝牌。',2,3],
 ['辩护','为他人移除至多 3 张指控或 1 张证据。',3,4],
 ['纵火','弃掉一人的全部手牌。',1,2],
 ['拘留','令一人跳过下个回合。可叠加。',3,6],
 ['诅咒','弃掉一人面前指定的蓝牌。',1,7],
 ['避难','持有期间免受夜袭。',1,8],
 ['信徒','他人不能直接对你打红牌。嫁祸仍有效，角色版中也挡不住医生的技能。',1,9],
 ['情侣','两名持有者同生共死。两张同在一人面前则一同弃掉。',2,10],
 ['抢劫','将一人的全部手牌交给另一人。',1,11],
 ['女巫','曾持有即为女巫。此牌翻开时出局。',0,12],
 ['警长','持暗牌者夜里可保护他人。幽灵模式还可自保或放弃，翻出警长牌女巫胜。',0,13],
 ['村民','普通身份。所有身份牌翻开时出局。',0,14],
 ['黑猫','抽到传染的人先揭开你的一张身份牌。',1,15]
];
CARDS[-1]=['传染','每个人同时从左邻拿一张暗牌。',1,11];
CARDS[-2]=['夜晚','女巫袭击、警长守护，然后决定是否自首。',1,10];
// [职业, 技能, 人物]
const JOBS=[
 ['孩童','发起审判时，可移除自己面前的所有红牌。','Abigail Williams'],
 ['少女','发起审判时，可在翻牌前抽两张，本回合可用。','Ann Putnam'],
 ['布道者','对你的证据仅算 1 点。','Cotton Mather'],
 ['地主','抽牌回合若抽到两张普通指控，展示并多抽一张。','Giles Corey'],
 ['大力士','你受到 8 点指控才会被审判。','George Burroughs'],
 ['农夫','其他人死亡时获得其手牌和蓝牌，与复制者轮流挑选。','John Proctor'],
 ['裁缝','复制右边第一名存活者的能力。','Martha Corey'],
 ['女仆','免受黑猫、情侣的负面效果。','Mary Warren'],
 ['主妇','他人身份被审判或黑猫揭开时，可抽一张。','Rebecca Nurse'],
 ['牧师','限两次。可用抽牌回合从弃牌堆选一至两张非黑牌。','Samuel Parris'],
 ['乞丐','免受抢劫和纵火。','Sarah Good'],
 ['法官','由你打到第 6 点即可审判，大力士则需 7 点。','Thomas Danforth'],
 ['说书人','限一次。抽牌前可用 60 秒重排牌堆，之后正常抽牌。','Tituba'],
 ['医生','可将辩护当作 7 点目击使用。','Will Griggs'],
 ['总督','限一次。自首时可以不翻身份牌。','William Phips']
];
if(typeof module!=='undefined') module.exports={CARDS,JOBS};

};
modules["./game"] = function(require,module){
'use strict';
const {randomInt}=require('node:crypto');
const {CARDS,JOBS}=require('./public/data');
const choose=a=>a[randomInt(a.length)];
function shuffle(a) {
  for(let i=a.length-1;i>0;i--) {
    const j=randomInt(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function check(ok,msg='当前无法执行这项操作') {if(!ok) throw new Error(msg)}
const living=g=>g.players.filter(p=>p.alive);
const actors=g=>living(g).filter(p=>!p.ghost);
const find=(g,id)=>g.players.find(p=>p.id===id);
const slots=p=>p.ids.map((_,i)=>i).filter(i=>!p.open[i]);
const sheriff=p=>slots(p).some(i=>p.ids[i]===13);
const blue=n=>[8,9,10,15].includes(n);
const banned=n=>blue(n)||n===3||n===11;
const unique=a=>[...new Set(a)];
const count=(a,n)=>a.filter(c=>c===n).length;
const take=(a,n)=>a.splice(a.indexOf(n),1)[0];
const picks=p=>slots(p).map(slot=>({type:'flip',slot}));
function pairs(p) {
  const ids=slots(p);
  if(ids.length===1) return [{type:'pair',slots:ids}];
  return ids.flatMap((slot,i)=>ids.slice(i+1).map(j=>({type:'pair',slots:[slot,j]})));
}
function neighbor(g,p,step=1) {
  let i=g.players.indexOf(p),n=g.players.length;
  do {i=(i+n+step)%n} while(!g.players[i].alive);
  return g.players[i];
}
function nextActor(g,p) {
  let t=neighbor(g,p);
  while(t.ghost) t=neighbor(g,t);
  return t;
}
const skill=(g,p)=>g.small||g.rules.basic?null:p.job===6?neighbor(g,p,-1).job:p.job;
const limit=(g,p)=>skill(g,p)===4?8:7;
function points(g,p) {
  const value=skill(g,p)===2?1:3;
  return p.red.reduce((s,n)=>s+(n===0?1:n===1?value:7),0);
}
function log(g,text,author='') {
  g.history.push({text,author,d:g.day});
  if(g.history.length>160) g.history.shift();
}
function discard(g,...cards) {
  g.trash.push(...cards.filter(n=>!g.duel||!banned(n)));
}
function restock(g) {
  if(g.deck.length) return;
  const pool=g.trash.splice(0);
  const night=pool.includes(-2);
  if(night) take(pool,-2);
  g.deck=shuffle(pool);
  if(night) g.deck.push(-2);
}
function reset(g) {
  g.players=g.players.filter(p=>!p.ghost);
  g.phase='lobby';
  g.flow=g.prompt=g.deadline=g.turnDeadline=null;
  g.small=false;
}
function start(g) {
  const seated=g.players.filter(p=>!p.ghost);
  check(seated.length>=2&&seated.length<=12,'需要 2～12 人，可添加电脑补位');
  g.small=seated.length<4;
  g.rules=g.small?{basic:!!g.variants?.basic}:{...g.variants};
  g.players=[];
  seated.forEach((p,i)=>{
    g.players.push(p);
    if(i<4-seated.length) {
      const name='幽灵'+(i+1);
      g.players.push({id:'ghost-'+i,name,ghost:true,online:true,bot:false});
    }
  });
  const n=g.players.length, size=n<8?5:n<10?4:3;
  const witches=(n<6?1:2)+Number(!!g.rules.extra);
  const ids=shuffle([13,...Array(witches).fill(12),...Array(n*size-witches-1).fill(14)]);
  const deck=shuffle(CARDS.slice(0,12).flatMap((c,i)=>Array(c[2]).fill(i)));
  const jobs=g.rules.basic?[]:shuffle(JOBS.map((_,i)=>i));
  Object.assign(g,{day:1,history:[],deck,trash:[],turn:null,winner:null,played:false,duel:false,
    turnDeadline:null,lastTurned:null,loser:null,reason:'',onTrial:new Set()});
  for(const p of g.players) {
    const choices=jobs.splice(0,!g.small&&n<=7?2:1);
    Object.assign(p,{ids:ids.splice(0,size),open:Array(size).fill(false),choices,job:choices[0]??null,
      hand:deck.splice(0,3),gear:[],red:[],skip:0,alive:true,notes:[],allies:[],uses:{},last:false,lastRed:null});
    p.witch=p.ids.includes(12);
  }
  deck.push(-1);
  shuffle(deck).push(-2);
  g.flow=gameplay(g);
  advance(g);
}

// A yielded prompt is a server-owned list of legal actions per seat.
// Interrupts such as a Night from a bonus draw resume at the exact call site.
function advance(g,answer) {
  const {done,value}=g.flow.next(answer);
  g.serial=(g.serial||0)+1;
  g.answers={};
  g.prompt=value;
  g.phase=done?'over':value.phase;
  // The hourglass belongs to this turn. Sub-prompts (e.g. a trial)
  // cannot erase it, nor can they force an answer to an unrelated question.
  g.deadline=g.phase==='day'?g.turnDeadline:value?.seconds?Date.now()+value.seconds*1000:null;
  if(done) log(g,g.winner+'阵营获胜，身份全部公开。');
}
function* ask(phase,players,choices,info={},seconds=0) {
  const actions={};
  for(const p of players) actions[p.id]=choices(p);
  return yield {phase,actions,info,seconds};
}
function* one(phase,p,options,extra={},seconds=0) {
  const answers=yield* ask(phase,[p],()=>options,{actor:p.id,...extra},seconds);
  return answers[p.id];
}
function teams(g) {
  const witches=living(g).filter(t=>t.witch);
  for(const p of witches) p.allies=witches.map(t=>t.id);
  return witches;
}
function* selectWitches(g,phase) {
  const witches=teams(g).filter(p=>!p.ghost);
  if(!witches.length) return choose(living(g));
  const votes=yield* ask(phase,witches,()=>living(g).map(t=>({type:'target',target:t.id})));
  const ids=Object.values(votes).map(x=>x.target);
  const best=Math.max(...ids.map(id=>count(ids,id)));
  return find(g,choose(unique(ids.filter(id=>count(ids,id)===best))));
}
function checkWin(g) {
  if(g.winner) return;
  if(g.small) {
    const shown=n=>g.players.some(p=>p.ids.some((id,i)=>id===n&&p.open[i]));
    if(shown(12)) {g.winner='村民';g.reason='女巫牌已揭开'}
    else if(shown(13)) {g.winner='女巫';g.reason='警长牌已揭开'}
    else if(g.players.some(t=>!t.alive)) {g.winner='女巫';g.reason='有玩家或幽灵出局'}
    else if(actors(g).every(t=>t.witch)) {
      g.winner='女巫';
      g.loser=g.lastTurned;
      g.reason='所有非幽灵玩家都已成为女巫，最后转变者落败';
    }
    return;
  }
  const left=living(g);
  if(!left.some(t=>t.ids.includes(12))) g.winner='村民';
  else if(left.every(t=>t.witch)) g.winner='女巫';
}
function duel(g) {
  if(g.winner||g.duel||living(g).length!==2) return;
  g.duel=true;
  for(const p of living(g)) {
    p.hand=p.hand.filter(n=>!banned(n));
    p.gear=[];
  }
  g.deck=g.deck.filter(n=>!banned(n));
  g.trash=g.trash.filter(n=>!banned(n));
  log(g,'最终对决，移除全部蓝牌、抢劫和嫁祸。');
}
// Resolve one death, including inheritance. If this determines the winner
// the second death of a linked pair must not overwrite that result.
function* removePlayer(g,p) {
  const heirs=living(g).filter(t=>t!==p&&skill(g,t)===5).sort((a,b)=>a.job===5?-1:1);
  p.alive=false;
  p.open.fill(true);
  const loot=[...p.hand.splice(0),...p.gear.splice(0)];
  discard(g,...p.red.splice(0),...Array(p.skip).fill(6));
  p.skip=0;
  log(g,p.name+' 出局'+(g.rules.silent?'':'，属于'+(p.witch?'女巫':'村民')+'阵营')+'。');
  checkWin(g);
  if(g.winner||!heirs.length) discard(g,...loot);
  else if(heirs.length===1) heirs[0].hand.push(...loot);
  else {
    let i=0;
    while(loot.length) {
      const heir=heirs[i++%2];
      const a=yield* one('inherit',heir,unique(loot).map(n=>({type:'take',n})));
      heir.hand.push(take(loot,a.n));
    }
  }
}
function* die(g,p,cause) {
  const partner=p.gear.includes(10)&&living(g).find(t=>t!==p&&t.gear.includes(10)&&skill(g,t)!==7);
  const victims=partner?[p,partner]:[p];
  const martha=!g.small&&!g.rules.basic&&living(g).find(t=>t.job===6&&!victims.includes(t));
  const below=martha&&points(g,martha)<limit(g,martha);
  if(partner&&!g.small) {
    // p. 13: only prompt when the two orders produce different winners.
    const rest=living(g).filter(t=>!victims.includes(t));
    if(victims.some(t=>!t.witch)&&victims.some(t=>t.ids.includes(12))
      &&rest.every(t=>t.witch&&!t.ids.includes(12))) {
      const chooser=cause?.alive?cause:nextActor(g,p);
      log(g,'情侣连死将决定胜负，由 '+chooser.name+' 决定谁先出局。');
      const first=yield* one('deathOrder',chooser,victims.map(t=>({
        type:'first',target:t.id,result:t.ids.includes(12)?'村民':'女巫'
      })));
      if(first.target===partner.id) victims.reverse();
    }
  }
  for(const t of victims) yield* removePlayer(g,t);
  duel(g);
  // Re-evaluate after every death, even in the middle of a draw or Night.
  if(!g.winner&&below&&martha.alive&&!g.onTrial.has(martha.id)&&points(g,martha)>=limit(g,martha)) {
    const source=find(g,martha.lastRed);
    const judge=source?.alive&&source!==martha?source:nextActor(g,martha);
    log(g,'裁缝的复制能力变化，现有指控已达到审判门槛。');
    yield* trial(g,judge,martha,false);
  }
}
function* reveal(g,p,selection,cause,confess=false) {
  for(const i of [selection].flat()) {
    p.open[i]=true;
    log(g,p.name+' 的 '+(i+1)+' 号身份是「'+CARDS[p.ids[i]][0]+'」。');
  }
  if(p.ids.some((id,i)=>id===12&&p.open[i])||!slots(p).length) yield* die(g,p,cause);
  if(g.small) checkWin(g);
  if(!confess&&!g.winner) {
    for(const t of living(g)) {
      if(!g.winner&&t!==p&&t.alive&&skill(g,t)===8) {
        const a=yield* one('bonus',t,[{type:'bonus',num:1},{type:'pass'}]);
        if(a.type==='bonus') yield* draw(g,t,1);
      }
    }
  }
}
function* chooseReveal(g,phase,actor,target) {
  if(!actor.alive) return choose(slots(target));
  const split=g.rules.two&&actor!==target&&slots(target).length>=4;
  const a=yield* one(phase,actor,split?pairs(target):picks(target),{target:target.id,split});
  if(!split) return a.slot;
  const chosen=yield* one('pickOne',target,a.slots.map(slot=>({type:'flip',slot})));
  return chosen.slot;
}
function* conspiracy(g,drawer) {
  log(g,drawer.name+' 抽到传染。');
  const cat=living(g).find(t=>t.gear.includes(15));
  if(cat&&skill(g,cat)!==7) {
    const slot=yield* chooseReveal(g,'cat',drawer,cat);
    yield* reveal(g,cat,slot,drawer);
  }
  if(g.winner) return;
  const left=living(g);
  // Receiving seats choose from their left. When a ghost receives,
  // the giver's next non-ghost on the left chooses the outgoing slot.
  // The proxy decision is sealed with the delegate's own pick.
  const delegates=new Map();
  for(const ghost of left.filter(t=>t.ghost)) {
    const giver=neighbor(g,ghost);
    delegates.set(nextActor(g,giver),{ghost,giver});
  }
  const choices=yield* ask('exchange',actors(g),p=>{
    const options=picks(neighbor(g,p));
    if(!delegates.has(p)) return options;
    const {ghost,giver}=delegates.get(p);
    return options.flatMap(a=>slots(giver).map(extra=>({...a,extra,proxy:giver.id,ghost:ghost.id})));
  });
  for(const [delegate,{ghost}] of delegates) choices[ghost.id]={slot:choices[delegate.id].extra};
  const moves=left.map(p=>{
    const from=neighbor(g,p),slot=choices[p.id].slot;
    const out=choices[neighbor(g,p,-1).id].slot;
    return {p,from,out,n:from.ids[slot],old:p.ids[out]};
  });
  const mixed=g.rules.mix?shuffle(moves.map(m=>m.n)):null;
  for(const {p,from,out,n:original,old} of moves) {
    const n=mixed?mixed.pop():original;
    p.ids[out]=n;
    if(n===12&&!p.witch&&!p.ghost) g.lastTurned=p.id;
    if(n===12) p.witch=true;
    note(g,p,'传出'+CARDS[old][0]+'，从 '+(mixed?'混洗牌堆':from.name)+' 收到'+CARDS[n][0]+'（'+(out+1)+' 号位）');
  }
  log(g,(mixed?'混洗':'')+'传染完成，请重新查看自己的身份。');
  checkWin(g);
}
function note(g,p,text) {
  p.notes.unshift('第 '+g.day+' 天 · '+text);
  p.notes=p.notes.slice(0,12);
}
function* night(g,drawer) {
  log(g,'夜幕降临，女巫秘密选择目标。');
  const target=yield* selectWitches(g,'night');
  const cop=actors(g).find(sheriff);
  let guard;
  if(cop) {
    const options=living(g).filter(t=>g.small||t!==cop).map(t=>({type:'target',target:t.id}));
    if(g.small) options.push({type:'pass'});
    const a=yield* ask('guard',[cop],()=>options);
    guard=find(g,a[cop.id].target);
    if(guard) log(g,'警长保护了 '+guard.name+'。');
  }
  const conf=yield* ask('confess',actors(g),p=>{
    const list=[{type:'pass'},...picks(p)];
    if(skill(g,p)===14&&!p.uses[14]) list.push({type:'free'});
    return list;
  },{},30);
  for(const p of actors(g)) {
    if(!p.alive) continue;
    if(conf[p.id].type==='flip') yield* reveal(g,p,conf[p.id].slot,p,true);
    if(conf[p.id].type==='free') {p.uses[14]=1;log(g,p.name+' 使用总督特权自首。')}
    if(g.winner) return;
  }
  log(g,'女巫选择了 '+target.name+'。');
  if(target.alive) {
    if(target===guard||(conf[target.id]&&conf[target.id].type!=='pass')||target.gear.includes(8)) log(g,target.name+' 避过夜袭。');
    else if(g.small) {
      const chooser=nextActor(g,target);
      const a=yield* one('wound',chooser,pairs(target),{target:target.id});
      yield* reveal(g,target,a.slots,chooser);
    } else yield* die(g,target,drawer);
  }
  if(!g.winner) g.day++;
}
function* draw(g,p,num,regular=false,burn=false) {
  let simple=0;
  for(let i=0;i<num&&p.alive&&!g.winner;i++) {
    restock(g);
    if(!g.deck.length) break;
    const n=g.deck.shift();
    if(n===-1) yield* conspiracy(g,p);
    else if(n===-2) yield* night(g,p);
    else if(burn) {
      discard(g,n);
      log(g,'查验弃牌 · '+CARDS[n][0]);
    }
    else {
      p.hand.push(n);
      if(n===0) simple++;
    }
    if(n<0) discard(g,n);
    if(!g.deck.length) restock(g);
    if(regular&&i===1&&simple===2&&p.alive&&skill(g,p)===3) {
      log(g,p.name+' 展示两张指控，再抽一张。');
      num++;
    }
  }
}
function* inspect(g,p,ghost) {
  const {slot}=yield* one('inspect',p,picks(ghost),{target:ghost.id});
  const n=ghost.ids[slot];
  note(g,p,'查验 '+ghost.name+' 看到了「'+CARDS[n][0]+'」，其暗牌已洗混。');
  const indexes=slots(ghost);
  const hidden=shuffle(indexes.map(i=>ghost.ids[i]));
  indexes.forEach((i,j)=>{ghost.ids[i]=hidden[j]});
  log(g,p.name+' 查验了 '+ghost.name+'，暗牌已洗混，弃掉牌顶两张。');
  yield* draw(g,p,2,false,true);
}
function legal(g,p) {
  const others=living(g).filter(t=>t!==p),job=skill(g,p);
  const a=[{type:g.played?'end':'draw'}];
  if(!g.played) {
    if(g.small) for(const t of others.filter(t=>t.ghost)) a.push({type:'peek',target:t.id});
    if(job===12&&!p.uses[12]) a.push({type:'sort'});
    if(job===9&&(p.uses[9]||0)<2 && g.trash.some(n=>n>=0)) a.push({type:'salvage'});
  }
  for(const n of unique(p.hand)) for(const t of others) {
    const base={type:'play',n,target:t.id};
    if(n<=2&&t.gear.includes(9)) continue;
    if(n===3||n===11) {
      if(n===3 && !(t.red.length||t.gear.length||t.skip)) continue;
      if(n===11 && !t.hand.length) continue;
      for(const dest of others) if(dest!==t) a.push({...base,to:dest.id});
    } else if(n===4) {
      for(let i=1;i<=Math.min(3,count(t.red,0));i++) a.push({...base,remove:i});
      if(t.red.includes(1)) a.push({...base,remove:-1});
      if(job===13) a.push({...base,witness:true});
    } else if(n===7) {
      for(const equip of t.gear) a.push({...base,equip});
    } else a.push(base);
  }
  return a;
}
function* trial(g,p,t,allowAbility=true) {
  if(g.onTrial.has(t.id)) return;
  g.onTrial.add(t.id);
  try {
    yield* resolveTrial(g,p,t,allowAbility);
  } finally {
    g.onTrial.delete(t.id);
  }
}
function* resolveTrial(g,p,t,allowAbility) {
  log(g,t.name+' 受到审判。');
  const job=skill(g,p);
  if(allowAbility&&(job===1||(job===0&&p.red.length))) {
    const a=yield* one('bonus',p,[job===1?{type:'bonus',num:2}:{type:'clear'},{type:'pass'}]);
    if(a.type==='bonus') yield* draw(g,p,2);
    if(a.type==='clear') discard(g,...p.red.splice(0));
  }
  if(g.winner||!t.alive) return;
  const slot=yield* chooseReveal(g,'trial',p,t);
  discard(g,...t.red.splice(0));
  t.lastRed=null;
  yield* reveal(g,t,slot,p);
}
function* play(g,p,a) {
  const n=take(p.hand,a.n),t=find(g,a.target),dest=find(g,a.to);
  g.played=true;
  log(g,p.name+' 对 '+t.name+' 使用「'+CARDS[n][0]+'」'+(dest?'，移给 '+dest.name:'')+'。');
  let accused;
  if(n<=2||a.witness) {
    t.red.push(n);
    accused=t;
  } else if(blue(n)) t.gear.push(n);
  else if(n===6) t.skip++;
  else {
    discard(g,n);
    if(n===3) {
      dest.skip+=t.skip;
      t.skip=0;
      dest.gear.push(...t.gear.splice(0));
      if(t.red.length) {dest.red.push(...t.red.splice(0));accused=dest}
    }
    if(n===4) {
      if(a.remove===-1) discard(g,take(t.red,1));
      else for(let i=0;i<a.remove;i++) discard(g,take(t.red,0));
    }
    if(n===5||n===11) {
      if(skill(g,t)===10) log(g,'乞丐免受纵火和抢劫。');
      else if(n===5) discard(g,...t.hand.splice(0));
      else dest.hand.push(...t.hand.splice(0));
    }
    if(n===7) discard(g,take(t.gear,a.equip));
  }
  const holder=dest||t;
  if(count(holder.gear,10)===2) {
    discard(g,take(holder.gear,10),take(holder.gear,10));
    log(g,'两张情侣牌在同一人面前，一起弃掉。');
  }
  if(accused) {
    accused.lastRed=p.id;
    if(points(g,accused)>=limit(g,accused)-Number(skill(g,p)===11)) yield* trial(g,p,accused);
  }
}
function* gameplay(g) {
  log(g,'身份牌已秘密发放。按座位号递增顺序行动。');
  if(g.small) log(g,'幽灵模式 · 幽灵没有回合，全部角色技能停用。');
  if(g.rules.basic) {
    log(g,'基础版 · 本局不发公开角色牌，所有人都没有角色技能。');
  } else {
    const selections=yield* ask('opening',actors(g),p=>p.choices.map(job=>({type:'job',job})));
    for(const t of actors(g)) t.job=selections[t.id].job;
  }
  let p=yield* selectWitches(g,'dawn');
  p.gear.push(15);
  log(g,'黑猫来到 '+p.name+' 身旁。');
  if(p.ghost) p=nextActor(g,p);
  log(g,p.name+' 先手。');
  while(!g.winner) {
    g.turn=p.id;
    g.played=false;
    g.turnDeadline=null;
    if(p.skip) {p.skip--;discard(g,6);log(g,p.name+' 被拘留，跳过回合。')}
    else while(p.alive&&!g.winner) {
      const a=yield* one('day',p,legal(g,p));
      if(a.type==='play') {
        yield* play(g,p,a);
        continue;
      }
      if(a.type==='peek') yield* inspect(g,p,find(g,a.target));
      if(a.type==='sort') {
        p.uses[12]=1;
        const order=yield* one('order',p,[{type:'order',deck:[...g.deck]}],{},60);
        g.deck=order.deck;
        log(g,p.name+' 使用说书人的能力。');
      }
      if(a.type==='draw'||a.type==='sort') {
        log(g,p.name+' 选择抽牌。');
        yield* draw(g,p,2,true);
      }
      if(a.type==='salvage') {
        p.uses[9]=(p.uses[9]||0)+1;
        for(let i=0;i<2;i++) {
          const options=unique(g.trash.filter(n=>n>=0)).map(n=>({type:'take',n}));
          if(!options.length) break;
          if(i) options.push({type:'pass'});
          const pick=yield* one('salvage',p,options);
          if(pick.type==='pass') break;
          p.hand.push(take(g.trash,pick.n));
        }
        log(g,p.name+' 从弃牌堆取牌。');
      }
      break;
    }
    if(!g.winner) p=nextActor(g,p);
  }
}
function needs(g,p) {
  return !!(g.phase!=='lobby'&&g.prompt?.actions[p.id]&&!g.answers[p.id]);
}
function act(g,p,a) {
  check(!p.ghost,'幽灵没有行动回合');
  if(a.type==='say') {
    check(typeof a.text==='string'&&a.text.trim()&&a.text.length<=100,'请输入 1～100 字');
    if(!p.alive) {
      check(!p.last&&[...a.text.trim()].length<=3,'遗言仅限一次，最多三个字');
      p.last=true;
    } else check(['day','trial'].includes(g.phase),'仅限白天发言');
    log(g,a.text.trim(),p.name+(p.alive?'':' · 遗言'));
    return;
  }
  check(a.serial===g.serial,'牌桌已更新，请重新操作');
  if(a.type==='timer') {
    check(g.phase==='day'&&!g.deadline&&p.alive);
    g.turnDeadline=g.deadline=Date.now()+30000;
    log(g,p.name+' 翻转了沙漏。');
    return;
  }
  if(a.type==='swap') {
    check(g.phase==='day'&&p.alive&&slots(p).includes(a.i)&&slots(p).includes(a.j));
    [p.ids[a.i],p.ids[a.j]]=[p.ids[a.j],p.ids[a.i]];
    return;
  }
  check(a.type==='answer'&&needs(g,p),'请等待其他玩家');
  const actions=g.prompt.actions[p.id];
  check(Number.isInteger(a.index)&&actions[a.index],'无效操作');
  const choice=actions[a.index];
  if(choice.type==='order' && a.deck!==undefined) {
    const signature=arr=>JSON.stringify([...arr].sort((a,b)=>a-b));
    check(Array.isArray(a.deck)&&a.deck.every(Number.isInteger)&&signature(a.deck)===signature(choice.deck),'牌序无效');
    choice.deck=a.deck;
  }
  g.answers[p.id]=choice;
  if(!g.players.some(t=>needs(g,t))) advance(g,g.answers);
}
function expire(g,now) {
  if(g.phase==='lobby'||!g.deadline||g.deadline>now) return;
  const serial=g.serial;
  for(const t of g.players) if(g.serial===serial&&needs(g,t)) act(g,t,{type:'answer',index:0,serial});
}
function view(g,p) {
  const base={code:g.code,host:g.host,phase:g.phase,me:p.id,rev:g.rev,
    small:!!g.small,variants:g.phase==='lobby'?g.variants||{}:g.rules,
    players:g.players.map(t=>({id:t.id,name:t.name,bot:t.bot,ghost:!!t.ghost,online:t.online}))};
  if(g.phase==='lobby') return base;
  const over=g.phase==='over';
  base.players.forEach((u,i)=>{
    const t=g.players[i],expose=over||!t.alive;
    Object.assign(u,{alive:t.alive,acc:t.alive?points(g,t):0,limit:t.alive&&g.phase!=='opening'?limit(g,t):7,skip:t.skip,gear:t.gear,
      job:g.phase==='opening'?null:t.job,skill:g.phase==='opening'||!t.alive?null:skill(g,t),
      count:g.phase==='opening'?0:t.hand.length,open:t.open,ids:t.ids.map((n,j)=>expose||t===p||t.open[j]?n:null),
      witch:over||(!t.alive&&!g.rules.silent)||t===p||(p.alive&&p.allies.includes(t.id))?t.witch:null});
  });
  return {...base,history:g.history,day:g.day,turn:g.turn,serial:g.serial,info:g.prompt?.info||{},
    remaining:g.deck.length,played:g.played,winner:g.winner,reason:g.reason,loser:g.loser,
    hand:g.phase==='opening'?[]:p.hand,notes:p.notes,last:p.last,
    seconds:g.deadline?Math.max(0,Math.ceil((g.deadline-Date.now())/1000)):null,
    actions:needs(g,p)?g.prompt.actions[p.id]:[]};
}
function plan(g,p) {
  const list=g.prompt.actions[p.id];
  const opponents=living(g).filter(t=>t!==p&&!p.allies.includes(t.id));
  let option=choose(list);
  if(['night','dawn'].includes(g.phase)) option=list.find(a=>a.target===opponents[0]?.id)||option;
  if(g.phase==='cat'&&g.prompt.info.target===p.id) option=list.find(a=>p.ids[a.slot]===14)||option;
  if(g.phase==='confess') {
    const safe=list.filter(a=>p.ids[a.slot]===14);
    option=(!p.witch&&safe.length>1&&randomInt(5)===0)?safe[0]:list[0];
  }
  if(g.phase==='day') {
    const attacks=list.filter(a=>a.type==='play'&&(a.n<=2||[5,6,7,15].includes(a.n)||a.witness)
      &&opponents.some(t=>t.id===a.target));
    const support=list.filter(a=>a.type==='play'&&[4,8,9,10].includes(a.n)&&(!p.witch||p.allies.includes(a.target)));
    const score=a=>points(g,find(g,a.target))+(a.n<=2||a.witness?10:0);
    option=attacks.sort((a,b)=>score(b)-score(a))[0]||support[0]||list[0];
    if(!g.played&&p.hand.length<3&&randomInt(3)!==0) option=list[0];
    if(g.small&&!g.played&&randomInt(8)===0) option=choose(list.filter(a=>a.type==='peek'));
  }
  if(g.phase==='deathOrder') option=list.find(a=>a.result===(p.witch?'女巫':'村民'))||option;
  return {type:'answer',index:list.indexOf(option),serial:g.serial};
}
module.exports={start,reset,act,view,plan,check,needs,choose,expire};

};
modules["./rooms"] = function(require,module){
'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const QRCode=require('./vendor/QRCode');
const {start,reset,act,view,check,plan,needs,choose,expire}=require('./game');
const rooms=new Map();
const botNames='小满 纸鸢 森森 星河 果酱 圆月 麦芽 木棉 松子 阿栗 灰羽 胡桃'.split(' ');
function add(g,name,bot=false) {
  check(g.phase==='lobby','对局已开始，请等待下一局');
  check(g.players.length<12,'房间已满');
  check(typeof name==='string' && name.trim() && [...name.trim()].length<=10 && !/[\p{Cc}\p{Cf}]/u.test(name),'昵称需为 1～10 个可见字符');
  check(!g.players.some(p=>p.name===name.trim()),'昵称已被使用，换一个试试');
  check(!['幽灵1','幽灵2'].includes(name.trim()),'该昵称为幽灵座位保留');
  const p={name:name.trim(),id:randomUUID(),token:bot?null:randomUUID(),bot,online:true,seen:Date.now()};
  g.players.push(p);
  g.host ||=p.id;
  return p;
}
function transfer(g) {
  const next=g.players.find(t=>!t.bot&&!t.ghost&&t.online)||g.players.find(t=>!t.bot&&!t.ghost);
  if(!next) rooms.delete(g.code); else g.host=next.id;
}
function qr(url) {
  const q=new QRCode(-1,0);
  q.addData(url);q.make();
  const size=q.getModuleCount()+8;
  let d='';
  q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+d+'"/></svg>';
}
function dispatch(a,port,ips) {
  check(a && typeof a==='object','请求无效');
  if(a.type==='network') return {ips:ips(),port};
  if(a.type==='qr') {
    check(typeof a.url==='string' && /^http:\/\/[\d.]+:\d{1,5}\/\?room=\d{4}$/.test(a.url) && a.url.length<=60,'地址无效');
    return {svg:qr(a.url)};
  }
  let g=rooms.get(a.code),p;
  if(a.type==='create') {
    check(rooms.size<300,'房间过多，请稍后再试');
    let code;
    do {code=String(randomInt(1000,10000))} while(rooms.has(code));
    g={code,phase:'lobby',players:[],rev:0,variants:{}};
    p=add(g,a.name);
    rooms.set(code,g);
  } else {
    if(!g) return {expired:true,error:'找不到房间，请核对房间号'};
    if(a.type==='join') p=add(g,a.name);
    else {
      p=g.players.find(t=>t.token && t.token===a.token);
      if(!p) return {expired:true,error:'座位已失效，请重新加入'};
      p.seen=Date.now();
      if(!p.online) {p.online=true;g.rev++}
      if(g.deadline&&p.seen>=g.deadline) {expire(g,p.seen);g.rev++}
      if(a.type==='poll') return a.rev===g.rev?{}:{state:view(g,p)};
      if(a.type==='leave') {
        if(['lobby','over'].includes(g.phase)) g.players.splice(g.players.indexOf(p),1);
        else {p.token=null;p.bot=true}
        if(p.id===g.host) transfer(g);
        g.rev++;
        return {left:true};
      }
      if(['start','bot','remove','reset','variant'].includes(a.type)) {
        check(g.host===p.id,'仅房主可操作');
        if(a.type==='reset') {
          check(g.phase!=='lobby');
          reset(g);
        } else {
          check(g.phase==='lobby');
          if(a.type==='variant') {
            check(['basic','mix','silent','two','extra'].includes(a.key)&&typeof a.enabled==='boolean');
            g.variants[a.key]=a.enabled;
          }
          if(a.type==='bot') {
            const names=botNames.filter(n=>!g.players.some(t=>t.name===n));
            check(names.length,'房间已满');
            add(g,choose(names),true);
          }
          if(a.type==='remove') {
            const i=g.players.findIndex(t=>t.id===a.target && t!==p);
            check(i>=0);
            g.players.splice(i,1);
          }
          if(a.type==='start') {
            check(g.players.every(t=>t.online),'请先移除离线玩家');
            start(g);
          }
        }
      } else {
        check(g.phase!=='lobby' && g.phase!=='over');
        act(g,p,a);
      }
    }
  }
  g.rev++;
  g.nextBot=Date.now()+800;
  return {state:view(g,p),token:p.token};
}
function tick(now=Date.now()) {
  for(const g of rooms.values()) {
    if(g.phase!=="lobby" && g.deadline && now>=g.deadline) {expire(g,now);g.rev++}
    const humans=g.players.filter(p=>!p.bot&&!p.ghost);
    if(!humans.length || humans.every(p=>now-p.seen>2*3600000)) {rooms.delete(g.code);continue}
    for(const t of humans) if(t.online && now-t.seen>15000) {t.online=false;g.rev++}
    const host=humans.find(t=>t.id===g.host);
    if(!g.fixedHost && host && now-host.seen>45000 && humans.some(t=>t.online)) {transfer(g);g.rev++}
    if(g.phase==='lobby'||g.phase==='over'||now<g.nextBot||!humans.some(t=>t.online)) continue;
    const candidates=g.players.filter(t=>(t.bot||now-t.seen>45000)&&needs(g,t));
    if(!candidates.length) continue;
    const p=candidates[0];
    act(g,p,{...plan(g,p),serial:g.serial,phase:g.phase});
    g.rev++;
    g.nextBot=now+(['day','trial'].includes(g.phase)?1000:260);
  }
}
module.exports={rooms,dispatch,tick,qr};

};
  const {rooms,dispatch,tick,qr}=load('./rooms');
  const table=()=>rooms.values().next().value;
  const journal=[];
  function apply(entry,replay=false) {
    const g=table(),rev=g?.rev;
    event=entry;
    index=0;
    let result;
    try {
      if(entry.command) {
        result=dispatch(entry.command);
        if(entry.command.type==='create') table().fixedHost=true;
      } else if(g) {
        if(replay) g.players.forEach((p,i)=>{if(entry.seen[i]!=null)p.seen=entry.seen[i]});
        else entry.seen=g.players.map(p=>p.seen);
        tick(entry.at);
      }
    } catch(e) {
      if(replay&&!entry.failed) throw e;
      entry.failed=true;
      result={error:e.message};
    } finally {
      event=null;
    }
    if(rev!==table()?.rev) journal.push(entry);
    return result;
  }
  for(const entry of saved||[]) apply(entry,true);
  if(saved?.length&&table()) {
    for(const p of table().players) if(p.token) p.seen=Date.now();
  }
  return {journal, qr, table, run(command) {
    return apply({at:Date.now(),r:[],command});
  }};
};
