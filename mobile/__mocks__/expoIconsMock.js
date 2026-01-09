const React = require('react');

// Mock pour tous les icônes Expo
const MockIcon = (props) => {
  return React.createElement('div', { ...props, testID: 'mock-icon' }, props.name);
};

module.exports = MockIcon;
module.exports.default = MockIcon;
